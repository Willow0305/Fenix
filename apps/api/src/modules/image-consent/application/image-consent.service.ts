import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { AuditService } from '../../../common/audit/audit.service';
import {
  ageOn,
  civilToDate,
  dateToCivil,
  isCivilDate,
  todayIn
} from '../../../common/domain/civil-date';
import { AppError } from '../../../common/errors/app-error';
import type { Principal, RequestMeta } from '../../../common/http/request-context';
import { PrismaService, type PrismaTx } from '../../../common/prisma/prisma.service';
import {
  DOCUMENT_POLICY,
  type IncomingFile,
  MediaService
} from '../../media/application/media.service';
import { nextLegalVersion } from '../../settings/domain/legal-documents';
import {
  ADULT_AGE,
  DEFAULT_IMAGE_TERM,
  grantProblem,
  IMAGE_AUTHORIZATION_DOCUMENT,
  type ImageUse,
  type ImageUses,
  type Signer,
  SUPERSEDED_REASON
} from '../domain/image-consent-rules';

const TERM_KIND = 'IMAGE_AUTHORIZATION';
const MAX_TERM_LENGTH = 30_000;

export interface ImageTermView {
  readonly id: string;
  readonly version: number;
  readonly content: string;
  readonly publishedAt: string;
}

export interface ImageAuthorizationView {
  readonly id: string;
  readonly signer: Signer;
  readonly method: 'SIGNED_PAPER' | 'ONLINE';
  readonly signerName: string;
  readonly signedOn: string;
  readonly uses: ImageUses;
  readonly termVersion: number;
  readonly hasDocument: boolean;
  readonly recordedBy: string | null;
  readonly createdAt: string;
  readonly revokedAt: string | null;
  readonly revokeReason: string | null;
  readonly revokedBy: string | null;
}

export interface AthleteImageConsent {
  readonly athleteId: string;
  /** Menor de 18 ou sem data de nascimento: só o responsável autoriza. */
  readonly minor: boolean;
  readonly current: ImageAuthorizationView | null;
  readonly history: readonly ImageAuthorizationView[];
  readonly term: { readonly id: string; readonly version: number };
}

export interface MyImageConsent {
  readonly minor: boolean;
  readonly current: ImageAuthorizationView | null;
  readonly term: ImageTermView;
}

export interface MissingImageConsent {
  readonly total: number;
  readonly athletes: readonly { id: string; name: string; minor: boolean }[];
}

export interface GrantInput {
  readonly termVersionId: string;
  readonly signer: Signer;
  readonly signerName: string;
  readonly signedOn: string;
  readonly uses: ImageUses;
}

const VIEW_INCLUDE = {
  termVersion: { select: { version: true } },
  recordedBy: { select: { name: true } },
  revokedBy: { select: { name: true } }
} as const;

type AuthorizationRow = Prisma.ImageAuthorizationGetPayload<{ include: typeof VIEW_INCLUDE }>;

function toView(row: AuthorizationRow): ImageAuthorizationView {
  return {
    id: row.id,
    signer: row.signer,
    method: row.method,
    signerName: row.signerName,
    signedOn: dateToCivil(row.signedOn),
    uses: {
      allowsSiteAndSocial: row.allowsSiteAndSocial,
      allowsLiveStreams: row.allowsLiveStreams,
      allowsNameWithImage: row.allowsNameWithImage
    },
    termVersion: row.termVersion.version,
    hasDocument: row.documentId !== null,
    recordedBy: row.recordedBy?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
    revokeReason: row.revokeReason,
    revokedBy: row.revokedBy?.name ?? null
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function useFilter(use: ImageUse): Prisma.ImageAuthorizationWhereInput {
  switch (use) {
    case 'allowsSiteAndSocial':
      return { allowsSiteAndSocial: true };
    case 'allowsLiveStreams':
      return { allowsLiveStreams: true };
    case 'allowsNameWithImage':
      return { allowsNameWithImage: true };
  }
}

/**
 * Autorização de uso de imagem e voz de atletas (DT-119). O termo tem versões imutáveis;
 * a diretoria registra o termo assinado (com a cópia) e o atleta maior de idade pode
 * autorizar ou retirar na própria conta. Nada é apagado: retirar só preenche a revogação.
 */
@Injectable()
export class ImageConsentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: MediaService
  ) {}

  private today(): string {
    return todayIn();
  }

  private isMinor(birthDate: Date | null): boolean {
    return birthDate === null || ageOn(dateToCivil(birthDate), this.today()) < ADULT_AGE;
  }

  private latestTerm() {
    return this.prisma.legalDocumentVersion.findFirst({
      where: { kind: TERM_KIND },
      orderBy: { version: 'desc' }
    });
  }

  /** Termo em vigor; na primeira vez, publica o texto-modelo como versão 1. */
  async term(): Promise<ImageTermView> {
    let row = await this.latestTerm();

    if (row === null) {
      const first = nextLegalVersion(DEFAULT_IMAGE_TERM, null);

      if (first === null) {
        throw new Error('Texto-modelo do termo de imagem vazio.');
      }

      try {
        row = await this.prisma.legalDocumentVersion.create({
          data: { kind: TERM_KIND, ...first }
        });
      } catch (error) {
        // Duas pessoas abriram o termo ao mesmo tempo: a outra já publicou a versão 1.
        if (!isUniqueViolation(error)) {
          throw error;
        }

        row = await this.latestTerm();
      }
    }

    if (row === null) {
      throw new Error('Termo de imagem sem versão.');
    }

    return {
      id: row.id,
      version: row.version,
      content: row.content,
      publishedAt: row.publishedAt.toISOString()
    };
  }

  /** Novo texto do termo: vira uma versão nova; o mesmo texto não cria versão. */
  async publishTerm(actor: Principal, content: string, meta: RequestMeta): Promise<ImageTermView> {
    const text = content.replace(/\r\n/g, '\n').trim();

    if (text === '' || text.length > MAX_TERM_LENGTH) {
      throw AppError.validation(
        'INVALID_TERM',
        'Escreva o texto do termo (até 30 mil caracteres).',
        [
          {
            field: 'content',
            code: 'INVALID',
            message: 'Escreva o texto do termo (até 30 mil caracteres).'
          }
        ]
      );
    }

    const current = await this.term();
    const next = nextLegalVersion(text, await this.latestTerm());

    if (next === null) {
      return current;
    }

    try {
      const row = await this.prisma.legalDocumentVersion.create({
        data: { kind: TERM_KIND, ...next, publishedByUserId: actor.userId }
      });

      await this.audit.record({
        actorUserId: actor.userId,
        action: 'image_term.published',
        entityType: 'LegalDocumentVersion',
        entityId: row.id,
        after: { version: row.version, contentHash: row.contentHash },
        meta
      });

      return {
        id: row.id,
        version: row.version,
        content: row.content,
        publishedAt: row.publishedAt.toISOString()
      };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw AppError.conflict(
          'CONCURRENT_UPDATE',
          'Outra pessoa publicou o termo agora. Recarregue a página e confira o texto.'
        );
      }

      throw error;
    }
  }

  private async athlete(id: string) {
    const athlete = await this.prisma.athlete.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, fullName: true, birthDate: true }
    });

    if (athlete === null) {
      throw AppError.notFound('Atleta não encontrado.');
    }

    return athlete;
  }

  async forAthlete(athleteId: string): Promise<AthleteImageConsent> {
    const athlete = await this.athlete(athleteId);
    const [rows, term] = await Promise.all([
      this.prisma.imageAuthorization.findMany({
        where: { athleteId },
        include: VIEW_INCLUDE,
        orderBy: { createdAt: 'desc' }
      }),
      this.term()
    ]);
    const history = rows.map(toView);

    return {
      athleteId,
      minor: this.isMinor(athlete.birthDate),
      current: history.find((row) => row.revokedAt === null) ?? null,
      history,
      term: { id: term.id, version: term.version }
    };
  }

  private assertCurrentTerm(term: ImageTermView, termVersionId: string): void {
    if (term.id !== termVersionId) {
      throw AppError.conflict(
        'TERM_VERSION_CHANGED',
        `O termo foi atualizado (versão ${term.version}). Use o termo novo: imprima de novo ou releia antes de autorizar.`
      );
    }
  }

  private assertGrant(age: number | null, signer: Signer, uses: ImageUses): void {
    const problem = grantProblem({ age, signer, uses });

    switch (problem) {
      case null:
        return;
      case 'NO_USE':
        throw AppError.validation('NO_USE', 'Marque pelo menos um uso autorizado.', [
          { field: 'uses', code: 'INVALID', message: 'Marque pelo menos um uso autorizado.' }
        ]);
      case 'GUARDIAN_REQUIRED':
        throw AppError.validation(
          'GUARDIAN_REQUIRED',
          'Atleta menor de 18 anos (ou sem data de nascimento na ficha): só o pai, a mãe ou o responsável legal assina.',
          [
            {
              field: 'signer',
              code: 'INVALID',
              message: 'Para menor de idade, quem assina é o responsável.'
            }
          ]
        );
      case 'ADULT_SIGNS':
        throw AppError.validation(
          'ATHLETE_IS_ADULT',
          'Atleta maior de idade assina a própria autorização.',
          [{ field: 'signer', code: 'INVALID', message: 'Atleta maior de idade assina por si.' }]
        );
    }
  }

  /** Encerra a autorização em vigor (se houver) dentro da transação. */
  private async endActive(
    tx: PrismaTx,
    athleteId: string,
    actorUserId: string,
    reason: string,
    now: Date
  ): Promise<string | null> {
    const active = await tx.imageAuthorization.findFirst({
      where: { athleteId, revokedAt: null },
      select: { id: true }
    });

    if (active === null) {
      return null;
    }

    const { count } = await tx.imageAuthorization.updateMany({
      where: { id: active.id, revokedAt: null },
      data: { revokedAt: now, revokedById: actorUserId, revokeReason: reason }
    });

    if (count !== 1) {
      throw AppError.conflict(
        'CONCURRENT_UPDATE',
        'A autorização mudou agora. Recarregue a página e tente de novo.'
      );
    }

    return active.id;
  }

  /** Diretoria registra o termo assinado no papel, com a cópia (foto ou PDF). */
  async grant(
    actor: Principal,
    athleteId: string,
    input: GrantInput,
    file: IncomingFile | undefined,
    meta: RequestMeta
  ): Promise<AthleteImageConsent> {
    const athlete = await this.athlete(athleteId);
    const term = await this.term();
    const signerName = input.signerName.trim();
    const today = this.today();

    this.assertCurrentTerm(term, input.termVersionId);

    if (!isCivilDate(input.signedOn) || input.signedOn > today) {
      throw AppError.validation('INVALID_SIGNED_ON', 'Informe a data da assinatura, até hoje.', [
        { field: 'signedOn', code: 'INVALID', message: 'Informe a data da assinatura, até hoje.' }
      ]);
    }

    // Idade no dia da assinatura: o termo do responsável assinado antes dos 18 continua valendo.
    this.assertGrant(
      athlete.birthDate === null ? null : ageOn(dateToCivil(athlete.birthDate), input.signedOn),
      input.signer,
      input.uses
    );

    if (signerName === '') {
      throw AppError.validation('SIGNER_REQUIRED', 'Informe o nome de quem assinou.', [
        { field: 'signerName', code: 'INVALID', message: 'Informe o nome de quem assinou.' }
      ]);
    }

    if (file === undefined || file.size === 0) {
      throw AppError.validation('FILE_REQUIRED', 'Envie a foto ou o PDF do termo assinado.', [
        { field: 'file', code: 'INVALID', message: 'Envie a foto ou o PDF do termo assinado.' }
      ]);
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const now = new Date();
        const stored = await this.media.store(
          file,
          { ...DOCUMENT_POLICY, kind: 'CONTRACT', classification: 'CONFIDENTIAL' },
          actor.userId,
          tx
        );
        const document = await tx.athleteDocument.create({
          data: {
            athleteId,
            mediaFileId: stored.id,
            documentType: IMAGE_AUTHORIZATION_DOCUMENT,
            issuedOn: civilToDate(input.signedOn)
          },
          select: { id: true }
        });
        const replaced = await this.endActive(tx, athleteId, actor.userId, SUPERSEDED_REASON, now);
        const created = await tx.imageAuthorization.create({
          data: {
            athleteId,
            termVersionId: term.id,
            signer: input.signer,
            method: 'SIGNED_PAPER',
            signerName,
            signedOn: civilToDate(input.signedOn),
            ...input.uses,
            documentId: document.id,
            recordedById: actor.userId
          },
          select: { id: true }
        });

        await this.audit.record(
          {
            actorUserId: actor.userId,
            action: 'image_consent.granted',
            entityType: 'Athlete',
            entityId: athleteId,
            after: {
              authorizationId: created.id,
              method: 'SIGNED_PAPER',
              signer: input.signer,
              termVersion: term.version,
              replaced,
              ...input.uses
            },
            meta
          },
          tx
        );
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw AppError.conflict(
          'CONCURRENT_UPDATE',
          'Outra autorização foi registrada agora. Recarregue a página e confira.'
        );
      }

      throw error;
    }

    return this.forAthlete(athleteId);
  }

  /** Diretoria registra a retirada pedida pelo atleta ou pelo responsável. */
  async revoke(
    actor: Principal,
    athleteId: string,
    reason: string,
    meta: RequestMeta
  ): Promise<AthleteImageConsent> {
    await this.athlete(athleteId);
    await this.revokeActive(actor.userId, athleteId, reason.trim(), 'BOARD', meta);

    return this.forAthlete(athleteId);
  }

  private async revokeActive(
    actorUserId: string,
    athleteId: string,
    reason: string,
    by: 'BOARD' | 'ATHLETE',
    meta: RequestMeta
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const ended = await this.endActive(tx, athleteId, actorUserId, reason, new Date());

      if (ended === null) {
        throw AppError.conflict('NO_AUTHORIZATION', 'Não há autorização de imagem em vigor.');
      }

      await this.audit.record(
        {
          actorUserId,
          action: 'image_consent.revoked',
          entityType: 'Athlete',
          entityId: athleteId,
          reason,
          after: { authorizationId: ended, by },
          meta
        },
        tx
      );
    });
  }

  /** Cópia assinada: leitura restrita e registrada na auditoria. */
  async file(actor: Principal, athleteId: string, authorizationId: string, meta: RequestMeta) {
    const row = await this.prisma.imageAuthorization.findFirst({
      where: { id: authorizationId, athleteId, document: { deletedAt: null } },
      select: { document: { select: { mediaFileId: true } } }
    });

    if (row?.document == null) {
      throw AppError.notFound('Termo assinado não encontrado.');
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'image_consent.document_read',
      entityType: 'Athlete',
      entityId: athleteId,
      after: { authorizationId },
      meta
    });

    return this.media.read(row.document.mediaFileId, actor, true);
  }

  private async ownAthlete(userId: string) {
    const athlete = await this.prisma.athlete.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true, fullName: true, birthDate: true }
    });

    if (athlete === null) {
      throw AppError.notFound('Sua conta não está ligada a um atleta do time.');
    }

    return athlete;
  }

  async mine(userId: string): Promise<MyImageConsent> {
    const athlete = await this.ownAthlete(userId);
    const consent = await this.forAthlete(athlete.id);

    return { minor: consent.minor, current: consent.current, term: await this.term() };
  }

  /** Atleta maior de idade autoriza na própria conta, depois de ler a versão em vigor. */
  async acceptMine(
    principal: Principal,
    input: { termVersionId: string; uses: ImageUses },
    meta: RequestMeta
  ): Promise<MyImageConsent> {
    const athlete = await this.ownAthlete(principal.userId);
    const term = await this.term();
    const today = this.today();
    const age = athlete.birthDate === null ? null : ageOn(dateToCivil(athlete.birthDate), today);

    if (age === null || age < ADULT_AGE) {
      throw AppError.conflict(
        'GUARDIAN_REQUIRED',
        'Atleta menor de 18 anos (ou sem data de nascimento na ficha): a autorização é assinada pelo responsável e registrada pela diretoria.'
      );
    }

    this.assertCurrentTerm(term, input.termVersionId);
    this.assertGrant(age, 'ATHLETE', input.uses);

    try {
      await this.prisma.$transaction(async (tx) => {
        const replaced = await this.endActive(
          tx,
          athlete.id,
          principal.userId,
          SUPERSEDED_REASON,
          new Date()
        );
        const created = await tx.imageAuthorization.create({
          data: {
            athleteId: athlete.id,
            termVersionId: term.id,
            signer: 'ATHLETE',
            method: 'ONLINE',
            signerName: athlete.fullName,
            signedOn: civilToDate(today),
            ...input.uses,
            recordedById: principal.userId
          },
          select: { id: true }
        });

        await this.audit.record(
          {
            actorUserId: principal.userId,
            action: 'image_consent.granted',
            entityType: 'Athlete',
            entityId: athlete.id,
            after: {
              authorizationId: created.id,
              method: 'ONLINE',
              signer: 'ATHLETE',
              termVersion: term.version,
              replaced,
              ...input.uses
            },
            meta
          },
          tx
        );
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw AppError.conflict(
          'CONCURRENT_UPDATE',
          'Sua autorização mudou agora. Recarregue a página.'
        );
      }

      throw error;
    }

    return this.mine(principal.userId);
  }

  /**
   * O próprio atleta retira a autorização na conta. Vale também para o atleta menor:
   * retirar só diminui o uso da imagem, no melhor interesse dele (ECA, art. 17).
   */
  async revokeMine(
    principal: Principal,
    reason: string | undefined,
    meta: RequestMeta
  ): Promise<MyImageConsent> {
    const athlete = await this.ownAthlete(principal.userId);
    const text = reason?.trim() ?? '';

    await this.revokeActive(
      principal.userId,
      athlete.id,
      text === '' ? 'Retirada pelo próprio atleta na conta.' : text.slice(0, 500),
      'ATHLETE',
      meta
    );

    return this.mine(principal.userId);
  }

  /** Atletas ativos sem autorização em vigor para o uso (ex.: antes de transmitir um jogo). */
  async missing(use: ImageUse): Promise<MissingImageConsent> {
    const where: Prisma.AthleteWhereInput = {
      status: 'ACTIVE',
      deletedAt: null,
      imageAuthorizations: { none: { revokedAt: null, ...useFilter(use) } }
    };
    const [total, rows] = await Promise.all([
      this.prisma.athlete.count({ where }),
      this.prisma.athlete.findMany({
        where,
        select: { id: true, fullName: true, preferredName: true, birthDate: true },
        orderBy: { fullName: 'asc' },
        take: 200
      })
    ]);

    return {
      total,
      athletes: rows.map((row) => ({
        id: row.id,
        name: row.preferredName ?? row.fullName,
        minor: this.isMinor(row.birthDate)
      }))
    };
  }
}
