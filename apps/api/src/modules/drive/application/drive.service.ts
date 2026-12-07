import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client';
import { AuditService } from '../../../common/audit/audit.service';
import { AppConfig } from '../../../common/config/app-config';
import { decryptField, encryptField } from '../../../common/crypto/data-cipher';
import { AppError } from '../../../common/errors/app-error';
import { type Page, pageArgs, type PageQueryDto, toPage } from '../../../common/http/pagination';
import type { Principal, RequestMeta } from '../../../common/http/request-context';
import { PrismaService } from '../../../common/prisma/prisma.service';
import {
  createState,
  DRIVE_FOLDERS,
  DRIVE_ROOT_FOLDER,
  DRIVE_SCOPE,
  type DriveDocumentKind,
  type DriveSubjectKind,
  pkceChallenge,
  pkceVerifier,
  safeDriveFileName,
  sameGoogleAccount,
  stateKey,
  verifyState
} from '../domain/drive-rules';
import { DriveGateway, DriveGatewayError } from '../infrastructure/drive-gateway';

/** Documento gerado pelo sistema, pronto para ir ao Drive. */
export interface DriveDocument {
  readonly kind: DriveDocumentKind;
  /** Origem: id da prestação de contas ou do comprovante; chave e período do relatório. */
  readonly sourceRef: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly content: Buffer;
  /** De quem são os dados pessoais do arquivo, para achar a cópia num pedido de titular. */
  readonly subject?: { readonly kind: DriveSubjectKind; readonly id: string } | null;
}

export interface DriveSaveResult {
  readonly id: string;
  readonly fileName: string;
  /** Link para abrir no Drive; nulo na simulação local. */
  readonly webViewLink: string | null;
  /** O mesmo arquivo já estava no Drive: nada foi enviado de novo. */
  readonly alreadySaved: boolean;
  readonly savedAt: string;
}

export interface DriveConnectionView {
  readonly status: 'ACTIVE' | 'NEEDS_RECONNECT';
  readonly accountEmail: string;
  readonly connectedAt: string;
  readonly connectedBy: string | null;
}

export interface DriveStatus {
  /** `off`: o servidor não tem o Google configurado. */
  readonly mode: 'off' | 'outbox' | 'google';
  readonly connection: DriveConnectionView | null;
}

export interface DriveUploadRow {
  readonly id: string;
  readonly kind: DriveDocumentKind;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly webViewLink: string | null;
  readonly uploadedBy: string | null;
  readonly createdAt: string;
  /** Enviado para a conta conectada agora (outra conta: link pode não abrir). */
  readonly currentAccount: boolean;
  readonly subjectKind: DriveSubjectKind | null;
  readonly subjectId: string | null;
  /** Cópia apagada do Drive (o registro do envio continua). */
  readonly removal: {
    readonly at: string;
    readonly by: string | null;
    readonly reason: string;
    readonly method: 'API' | 'MANUAL';
  } | null;
}

export interface DriveUploadFilters extends PageQueryDto {
  readonly kind?: DriveDocumentKind;
  readonly subjectId?: string;
  /** Parte do nome do arquivo. */
  readonly q?: string;
}

interface PreviousConnection {
  readonly id: string;
  readonly accountEmail: string;
  readonly refreshTokenEncrypted: string | null;
}

type FolderIds = Partial<Record<'root' | DriveDocumentKind, string>>;

const RECONNECT_MESSAGE =
  'O Google não aceita mais o acesso do sistema. Quem administra precisa conectar a conta Google de novo em Configurações → Google Drive.';

const UPLOAD_INCLUDE = {
  uploadedBy: { select: { name: true } },
  removedBy: { select: { name: true } }
} as const;

type UploadRow = Prisma.GoogleDriveUploadGetPayload<{ include: typeof UPLOAD_INCLUDE }>;

function uploadRow(row: UploadRow, currentConnectionId: string | undefined): DriveUploadRow {
  return {
    id: row.id,
    kind: row.kind,
    fileName: row.fileName,
    sizeBytes: row.sizeBytes,
    webViewLink: row.removedAt === null ? row.webViewLink : null,
    uploadedBy: row.uploadedBy?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    currentAccount: row.connectionId === currentConnectionId,
    subjectKind: (row.subjectKind as DriveSubjectKind | null) ?? null,
    subjectId: row.subjectId,
    removal:
      row.removedAt === null
        ? null
        : {
            at: row.removedAt.toISOString(),
            by: row.removedBy?.name ?? null,
            reason: row.removalReason ?? '',
            method: row.removalMethod === 'MANUAL' ? 'MANUAL' : 'API'
          }
  };
}

function folderIdsOf(value: unknown): FolderIds {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  ) as FolderIds;
}

/**
 * Google Drive do clube (DT-118). A administração conecta a conta Google do clube; a
 * diretoria salva documentos gerados pelo sistema com o botão "Salvar no Drive". O sistema só
 * enxerga as pastas e arquivos que ele mesmo cria; guarda o registro do envio (nome, tamanho,
 * hash, link), nunca uma cópia do conteúdo.
 */
@Injectable()
export class DriveService {
  private readonly logger = new Logger('GoogleDrive');
  /** Evita criar a mesma pasta duas vezes em envios simultâneos neste servidor. */
  private folderLock: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: AppConfig,
    private readonly gateway: DriveGateway
  ) {}

  private get key(): Buffer {
    return this.config.values.dataEncryptionKey;
  }

  private assertEnabled(): void {
    if (this.gateway.mode === 'off') {
      throw AppError.conflict(
        'DRIVE_OFF',
        'O Google Drive não está configurado neste servidor. Fale com quem administra o sistema.'
      );
    }
  }

  private inUse() {
    return this.prisma.googleDriveConnection.findFirst({
      where: { status: { not: 'DISCONNECTED' } },
      include: { connectedBy: { select: { name: true } } }
    });
  }

  async status(): Promise<DriveStatus> {
    const connection = this.gateway.mode === 'off' ? null : await this.inUse();

    return {
      mode: this.gateway.mode,
      connection:
        connection === null || connection.status === 'DISCONNECTED'
          ? null
          : {
              status: connection.status,
              accountEmail: connection.accountEmail,
              connectedAt: connection.connectedAt.toISOString(),
              connectedBy: connection.connectedBy?.name ?? null
            }
    };
  }

  /** Endereço da tela do Google para autorizar; vale por 10 minutos e só para quem pediu. */
  authorizationUrl(actor: Principal, now: Date = new Date()): { url: string } {
    this.assertEnabled();

    const key = stateKey(this.key);
    const state = createState(key, actor.userId, now);
    const nonce = state.split('.')[2] ?? '';

    return { url: this.gateway.authorizationUrl(state, pkceChallenge(pkceVerifier(key, nonce))) };
  }

  /** Volta da tela do Google: troca o código pelo acesso e passa a usar esta conta. */
  async connect(
    actor: Principal,
    code: string,
    state: string,
    meta: RequestMeta,
    now: Date = new Date()
  ): Promise<DriveStatus> {
    this.assertEnabled();

    const key = stateKey(this.key);
    const check = verifyState(key, state, actor.userId, now);

    if (!check.ok) {
      throw AppError.validation(
        'DRIVE_STATE_INVALID',
        check.reason === 'EXPIRED'
          ? 'A autorização demorou mais de 10 minutos. Clique em "Conectar" de novo.'
          : 'Esta autorização não foi iniciada por você neste painel. Clique em "Conectar" de novo.'
      );
    }

    let grant;

    try {
      grant = await this.gateway.exchangeCode(code, pkceVerifier(key, check.nonce));
    } catch (error) {
      throw this.failure(error, 'DRIVE_CODE_INVALID');
    }

    if (!grant.scopes.includes(DRIVE_SCOPE)) {
      await this.gateway.revoke(grant.refreshToken);
      throw AppError.validation(
        'DRIVE_SCOPE_MISSING',
        'Na tela do Google, deixe marcada a permissão para o sistema criar e ver os próprios arquivos no Drive, e conecte de novo.'
      );
    }

    let previous: PreviousConnection | null;

    try {
      previous = await this.saveConnection(actor, grant, now);
    } catch (error) {
      // Sem registro, o acesso recém-concedido não fica solto no Google; mas, se for a mesma
      // conta já conectada, revogar derrubaria também a conexão em uso.
      const inUse = await this.inUse().catch(() => null);

      if (!sameGoogleAccount(inUse?.accountEmail, grant.accountEmail)) {
        await this.gateway.revoke(grant.refreshToken);
      }

      throw error;
    }

    // Fora da transação: retira o acesso da conta anterior no Google. Com a mesma conta, o
    // Google revogaria a autorização inteira, inclusive o token que acabou de ser salvo.
    if (
      previous?.refreshTokenEncrypted &&
      !sameGoogleAccount(previous.accountEmail, grant.accountEmail)
    ) {
      await this.gateway.revoke(decryptField(previous.refreshTokenEncrypted, this.key));
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'drive.connected',
      entityType: 'GoogleDriveConnection',
      before: previous ? { accountEmail: previous.accountEmail } : null,
      after: { accountEmail: grant.accountEmail },
      meta
    });

    return this.status();
  }

  /** Troca a conexão em uso pela nova; devolve a anterior, se havia. */
  private saveConnection(
    actor: Principal,
    grant: { accountEmail: string; refreshToken: string },
    now: Date
  ): Promise<PreviousConnection | null> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.googleDriveConnection.findFirst({
        where: { status: { not: 'DISCONNECTED' } },
        select: { id: true, accountEmail: true, refreshTokenEncrypted: true }
      });

      if (current !== null) {
        await tx.googleDriveConnection.update({
          where: { id: current.id },
          data: {
            status: 'DISCONNECTED',
            refreshTokenEncrypted: null,
            disconnectedAt: now,
            disconnectedById: actor.userId
          }
        });
      }

      await tx.googleDriveConnection.create({
        data: {
          accountEmail: grant.accountEmail,
          refreshTokenEncrypted: encryptField(grant.refreshToken, this.key),
          connectedById: actor.userId,
          connectedAt: now
        }
      });

      return current;
    });
  }

  /** Para de usar a conta Google; os arquivos já salvos continuam no Drive do clube. */
  async disconnect(actor: Principal, meta: RequestMeta): Promise<DriveStatus> {
    const current = await this.inUse();

    if (current === null) {
      throw AppError.conflict('DRIVE_NOT_CONNECTED', 'Nenhuma conta Google está conectada.');
    }

    const { count } = await this.prisma.googleDriveConnection.updateMany({
      where: { id: current.id, status: { not: 'DISCONNECTED' } },
      data: {
        status: 'DISCONNECTED',
        refreshTokenEncrypted: null,
        disconnectedAt: new Date(),
        disconnectedById: actor.userId
      }
    });

    if (count === 1 && current.refreshTokenEncrypted) {
      await this.gateway.revoke(decryptField(current.refreshTokenEncrypted, this.key));
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'drive.disconnected',
      entityType: 'GoogleDriveConnection',
      entityId: current.id,
      before: { accountEmail: current.accountEmail },
      meta
    });

    return this.status();
  }

  async uploads(query: DriveUploadFilters): Promise<Page<DriveUploadRow>> {
    const { skip, take, page, pageSize } = pageArgs(query);
    const search = query.q?.trim();
    const where = {
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      ...(search ? { fileName: { contains: search, mode: 'insensitive' as const } } : {})
    };
    const [rows, total, current] = await Promise.all([
      this.prisma.googleDriveUpload.findMany({
        where,
        include: UPLOAD_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      this.prisma.googleDriveUpload.count({ where }),
      this.inUse()
    ]);

    return toPage(
      rows.map((row) => uploadRow(row, current?.id)),
      total,
      page,
      pageSize
    );
  }

  /**
   * Apaga a cópia no Drive (pedido de titular, arquivo errado) e guarda o motivo (DT-120).
   * Cópia de outra conta Google o sistema não alcança: a pessoa apaga direto no Drive e
   * marca `manual`.
   */
  async remove(
    actor: Principal,
    id: string,
    input: { reason: string; manual: boolean },
    meta: RequestMeta
  ): Promise<DriveUploadRow> {
    const row = await this.prisma.googleDriveUpload.findUnique({ where: { id } });

    if (row === null) {
      throw AppError.notFound('Documento salvo não encontrado.');
    }

    if (row.removedAt !== null) {
      throw AppError.conflict('ALREADY_REMOVED', 'Esta cópia já foi apagada do Drive.');
    }

    if (!input.manual) {
      this.assertEnabled();

      const connection = await this.inUse();

      if (connection === null || connection.id !== row.connectionId) {
        throw AppError.conflict(
          'DRIVE_OTHER_ACCOUNT',
          'Este arquivo está em outra conta Google, que o sistema não acessa mais. Apague o arquivo direto no Drive e depois marque "Já apaguei no Drive".'
        );
      }

      if (connection.status === 'NEEDS_RECONNECT' || !connection.refreshTokenEncrypted) {
        throw AppError.conflict('DRIVE_RECONNECT', RECONNECT_MESSAGE);
      }

      try {
        await this.gateway.deleteFile(
          await this.gateway.accessToken(decryptField(connection.refreshTokenEncrypted, this.key)),
          row.driveFileId
        );
      } catch (error) {
        if (error instanceof DriveGatewayError && error.failure === 'REVOKED') {
          await this.markNeedsReconnect(connection.id);
        }

        throw this.failure(error, 'DRIVE_REJECTED');
      }
    }

    const method = input.manual ? 'MANUAL' : 'API';
    const { count } = await this.prisma.googleDriveUpload.updateMany({
      where: { id, removedAt: null },
      data: {
        removedAt: new Date(),
        removedById: actor.userId,
        removalReason: input.reason,
        removalMethod: method
      }
    });

    if (count !== 1) {
      throw AppError.conflict('ALREADY_REMOVED', 'Esta cópia já foi apagada do Drive.');
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'drive.removed',
      entityType: 'GoogleDriveUpload',
      entityId: id,
      reason: input.reason,
      after: { kind: row.kind, method },
      meta
    });

    const [updated, current] = await Promise.all([
      this.prisma.googleDriveUpload.findUniqueOrThrow({ where: { id }, include: UPLOAD_INCLUDE }),
      this.inUse()
    ]);

    return uploadRow(updated, current?.id);
  }

  /**
   * Salva um documento no Drive. O mesmo conteúdo da mesma origem não é enviado duas vezes
   * para a mesma conta: devolve o link do envio anterior.
   */
  async save(
    actor: Principal,
    document: DriveDocument,
    meta: RequestMeta
  ): Promise<DriveSaveResult> {
    this.assertEnabled();

    const connection = await this.inUse();

    if (connection === null) {
      throw AppError.conflict(
        'DRIVE_NOT_CONNECTED',
        'A conta Google do clube ainda não foi conectada. Quem administra conecta em Configurações → Google Drive.'
      );
    }

    if (connection.status === 'NEEDS_RECONNECT' || !connection.refreshTokenEncrypted) {
      throw AppError.conflict('DRIVE_RECONNECT', RECONNECT_MESSAGE);
    }

    const checksum = createHash('sha256').update(document.content).digest('hex');
    const fileName = safeDriveFileName(document.fileName);
    const previous = await this.prisma.googleDriveUpload.findFirst({
      where: {
        connectionId: connection.id,
        kind: document.kind,
        sourceRef: document.sourceRef,
        checksumSha256: checksum,
        removedAt: null
      },
      orderBy: { createdAt: 'desc' }
    });

    if (previous !== null) {
      return {
        id: previous.id,
        fileName: previous.fileName,
        webViewLink: previous.webViewLink,
        alreadySaved: true,
        savedAt: previous.createdAt.toISOString()
      };
    }

    let uploaded;

    try {
      const token = await this.gateway.accessToken(
        decryptField(connection.refreshTokenEncrypted, this.key)
      );
      const input = {
        name: fileName,
        mimeType: document.mimeType,
        content: document.content,
        description: 'Documento gerado pelo sistema do Fênix Vôlei.'
      };

      try {
        uploaded = await this.gateway.upload(token, {
          ...input,
          parentId: await this.folderFor(connection.id, token, document.kind)
        });
      } catch (error) {
        // Pasta apagada no Drive entre a conferência e o envio: cria de novo e tenta uma vez.
        if (!(error instanceof DriveGatewayError) || error.failure !== 'NOT_FOUND') {
          throw error;
        }

        await this.prisma.googleDriveConnection.update({
          where: { id: connection.id },
          data: { folderIds: {} }
        });
        uploaded = await this.gateway.upload(token, {
          ...input,
          parentId: await this.folderFor(connection.id, token, document.kind)
        });
      }
    } catch (error) {
      if (error instanceof DriveGatewayError && error.failure === 'REVOKED') {
        await this.markNeedsReconnect(connection.id);
      }

      throw this.failure(error, 'DRIVE_REJECTED');
    }

    const row = await this.prisma.googleDriveUpload.create({
      data: {
        connectionId: connection.id,
        kind: document.kind,
        sourceRef: document.sourceRef.slice(0, 200),
        fileName,
        mimeType: document.mimeType.slice(0, 150),
        sizeBytes: document.content.length,
        checksumSha256: checksum,
        driveFileId: uploaded.id.slice(0, 200),
        webViewLink: uploaded.webViewLink,
        uploadedById: actor.userId,
        subjectKind: document.subject?.kind ?? null,
        subjectId: document.subject?.id ?? null
      }
    });

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'drive.saved',
      entityType: 'GoogleDriveUpload',
      entityId: row.id,
      after: {
        kind: document.kind,
        sourceRef: row.sourceRef,
        fileName,
        sizeBytes: row.sizeBytes,
        checksumSha256: checksum
      },
      meta
    });

    return {
      id: row.id,
      fileName,
      webViewLink: row.webViewLink,
      alreadySaved: false,
      savedAt: row.createdAt.toISOString()
    };
  }

  /** Pasta do tipo de documento, dentro da pasta principal; recria a que sumiu do Drive. */
  private folderFor(connectionId: string, token: string, kind: DriveDocumentKind): Promise<string> {
    const run = this.folderLock.then(async () => {
      const row = await this.prisma.googleDriveConnection.findUniqueOrThrow({
        where: { id: connectionId },
        select: { folderIds: true }
      });
      const ids = folderIdsOf(row.folderIds);
      const ensure = async (
        slot: 'root' | DriveDocumentKind,
        name: string,
        parent: string | null
      ): Promise<string> => {
        const known = ids[slot];

        if (known && (await this.gateway.folderExists(token, known))) {
          return known;
        }

        const created = await this.gateway.createFolder(token, name, parent);

        ids[slot] = created;

        // Pasta principal nova: as de dentro ficaram na antiga.
        if (slot === 'root') {
          for (const other of Object.keys(DRIVE_FOLDERS) as DriveDocumentKind[]) {
            delete ids[other];
          }
        }

        await this.prisma.googleDriveConnection.update({
          where: { id: connectionId },
          data: { folderIds: ids }
        });

        return created;
      };
      const root = await ensure('root', DRIVE_ROOT_FOLDER, null);

      return ensure(kind, DRIVE_FOLDERS[kind], root);
    });

    // A fila continua mesmo se este envio falhar.
    this.folderLock = run.catch(() => undefined);

    return run;
  }

  private async markNeedsReconnect(connectionId: string): Promise<void> {
    const { count } = await this.prisma.googleDriveConnection.updateMany({
      where: { id: connectionId, status: 'ACTIVE' },
      data: { status: 'NEEDS_RECONNECT' }
    });

    if (count === 1) {
      this.logger.warn('O Google recusou o acesso; a conta precisa ser conectada de novo.');
      await this.audit.record({
        actorUserId: null,
        action: 'drive.access_lost',
        entityType: 'GoogleDriveConnection',
        entityId: connectionId
      });
    }
  }

  /** Falha do Google em mensagem para a pessoa; erros inesperados seguem para o filtro (500). */
  private failure(error: unknown, rejectedCode: string): unknown {
    if (!(error instanceof DriveGatewayError)) {
      return error;
    }

    this.logger.warn(error.message);

    switch (error.failure) {
      case 'REVOKED':
        return AppError.conflict('DRIVE_RECONNECT', RECONNECT_MESSAGE);
      case 'UNAVAILABLE':
        return AppError.conflict(
          'DRIVE_UNAVAILABLE',
          'O Google Drive não respondeu agora. Tente de novo em alguns minutos.'
        );
      default:
        return rejectedCode === 'DRIVE_CODE_INVALID'
          ? AppError.validation(
              'DRIVE_CODE_INVALID',
              'O Google não aceitou esta autorização (expirou ou já foi usada). Clique em "Conectar" de novo.'
            )
          : AppError.conflict(
              'DRIVE_REJECTED',
              'O Google Drive recusou o arquivo. Confira se há espaço no Drive do clube e tente de novo.'
            );
    }
  }
}
