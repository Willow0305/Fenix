import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import {
  type AppConfig,
  driveRedirectUri,
  type GoogleDriveConfig
} from '../../../common/config/app-config';
import { DRIVE_SCOPE, safeDriveFileName } from '../domain/drive-rules';

/**
 * Falha ao falar com o Google, sem dados pessoais nem a resposta do Google (DT-110):
 * - `REVOKED`: o acesso foi retirado ou expirou; só conectando de novo;
 * - `NOT_FOUND`: a pasta ou o arquivo não existe mais (apagado no Drive);
 * - `REJECTED`: o Google recusou o pedido (código vencido, arquivo inválido, cota);
 * - `UNAVAILABLE`: rede ou erro temporário do Google; vale tentar de novo.
 */
export type DriveFailure = 'REVOKED' | 'NOT_FOUND' | 'REJECTED' | 'UNAVAILABLE';

export class DriveGatewayError extends Error {
  constructor(
    readonly failure: DriveFailure,
    readonly httpStatus: number | null = null
  ) {
    super(`Google Drive: ${failure}${httpStatus ? ` (HTTP ${httpStatus})` : ''}.`);
    this.name = 'DriveGatewayError';
  }
}

export interface DriveGrant {
  readonly refreshToken: string;
  readonly accountEmail: string;
  /** Escopos concedidos; a pessoa pode desmarcar o acesso na tela do Google. */
  readonly scopes: readonly string[];
}

export interface DriveUploadInput {
  readonly name: string;
  readonly mimeType: string;
  readonly content: Buffer;
  readonly parentId: string;
  readonly description: string;
}

export interface DriveUploaded {
  readonly id: string;
  /** Link para abrir no Drive; nulo na simulação local. */
  readonly webViewLink: string | null;
}

/** Porta para o Google Drive (DT-110). */
export abstract class DriveGateway {
  /** `off`, `outbox` ou `google`. */
  abstract readonly mode: 'off' | 'outbox' | 'google';
  abstract authorizationUrl(state: string, codeChallenge: string): string;
  abstract exchangeCode(code: string, codeVerifier: string): Promise<DriveGrant>;
  abstract accessToken(refreshToken: string): Promise<string>;
  /** Pasta existe e não está na lixeira. */
  abstract folderExists(accessToken: string, folderId: string): Promise<boolean>;
  abstract createFolder(
    accessToken: string,
    name: string,
    parentId: string | null
  ): Promise<string>;
  abstract upload(accessToken: string, input: DriveUploadInput): Promise<DriveUploaded>;
  /**
   * Apaga de vez um arquivo que o sistema enviou (sem passar pela lixeira), para atender
   * pedido de titular (DT-112). Arquivo que já não existe conta como apagado.
   */
  abstract deleteFile(accessToken: string, fileId: string): Promise<void>;
  /** Retira o acesso do sistema na conta Google; falha não impede desconectar. */
  abstract revoke(refreshToken: string): Promise<void>;
}

export class DisabledDriveGateway extends DriveGateway {
  readonly mode = 'off';

  authorizationUrl(): string {
    throw new DriveGatewayError('UNAVAILABLE');
  }

  exchangeCode(): Promise<DriveGrant> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  accessToken(): Promise<string> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  folderExists(): Promise<boolean> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  createFolder(): Promise<string> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  upload(): Promise<DriveUploaded> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  deleteFile(): Promise<void> {
    return Promise.reject(new DriveGatewayError('UNAVAILABLE'));
  }

  revoke(): Promise<void> {
    return Promise.resolve();
  }
}

/** Código de teste que simula uma conta cujo acesso o Google retirou depois. */
export const OUTBOX_REVOKED_CODE = 'outbox-revogado';
const OUTBOX_PREFIX = 'outbox-';

/**
 * Simulação local (teste e desenvolvimento): a "tela do Google" volta direto para o painel
 * com um código falso, e cada pasta vira um diretório em `DRIVE_OUTBOX_DIR`.
 */
export class OutboxDriveGateway extends DriveGateway {
  readonly mode = 'outbox';
  private readonly dir: string;

  constructor(
    outboxDir: string,
    private readonly redirectUri: string
  ) {
    super();
    this.dir = resolve(outboxDir);
  }

  authorizationUrl(state: string): string {
    const url = new URL(this.redirectUri);

    url.searchParams.set('code', `${OUTBOX_PREFIX}${randomUUID()}`);
    url.searchParams.set('state', state);

    return url.toString();
  }

  exchangeCode(code: string): Promise<DriveGrant> {
    if (!code.startsWith(OUTBOX_PREFIX)) {
      return Promise.reject(new DriveGatewayError('REJECTED', 400));
    }

    return Promise.resolve({
      refreshToken: code === OUTBOX_REVOKED_CODE ? code : `${OUTBOX_PREFIX}${randomUUID()}`,
      accountEmail: 'drive-de-teste@fenix.example',
      scopes: [DRIVE_SCOPE]
    });
  }

  accessToken(refreshToken: string): Promise<string> {
    return refreshToken === OUTBOX_REVOKED_CODE
      ? Promise.reject(new DriveGatewayError('REVOKED', 400))
      : Promise.resolve(`outbox-access-${randomUUID()}`);
  }

  async folderExists(_accessToken: string, folderId: string): Promise<boolean> {
    return /^[\w-]+$/.test(folderId) && (await stat(join(this.dir, folderId)).catch(() => null))
      ? true
      : false;
  }

  async createFolder(_accessToken: string, name: string, parentId: string | null): Promise<string> {
    const id = randomUUID();

    await mkdir(join(this.dir, id), { recursive: true });
    await writeFile(
      join(this.dir, id, '_pasta.json'),
      JSON.stringify({ name, parentId }, null, 2),
      'utf8'
    );

    return id;
  }

  async upload(_accessToken: string, input: DriveUploadInput): Promise<DriveUploaded> {
    if (!(await this.folderExists('', input.parentId))) {
      throw new DriveGatewayError('NOT_FOUND', 404);
    }

    const id = randomUUID();

    await writeFile(
      join(this.dir, input.parentId, `${id}-${safeDriveFileName(input.name)}`),
      input.content
    );

    return { id, webViewLink: null };
  }

  async deleteFile(_accessToken: string, fileId: string): Promise<void> {
    if (!/^[\w-]+$/.test(fileId)) {
      throw new DriveGatewayError('REJECTED', 400);
    }

    for (const folder of await readdir(this.dir).catch(() => [])) {
      const files = await readdir(join(this.dir, folder)).catch(() => []);

      for (const file of files.filter((name) => name.startsWith(`${fileId}-`))) {
        await rm(join(this.dir, folder, file), { force: true });
      }
    }
  }

  revoke(): Promise<void> {
    return Promise.resolve();
  }

  /** Para testes: conteúdo gravado de um arquivo enviado. */
  async read(folderId: string, uploadedId: string, name: string): Promise<Buffer> {
    return readFile(join(this.dir, folderId, `${uploadedId}-${safeDriveFileName(name)}`));
  }
}

const TIMEOUT_MS = 30_000;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

/** Erro do Google em falha conhecida, sem copiar a mensagem (pode conter nomes de arquivo). */
export function googleFailure(status: number, body: unknown): DriveGatewayError {
  const error = (body as { error?: unknown } | null)?.error;

  if (error === 'invalid_grant' || status === 401) {
    return new DriveGatewayError('REVOKED', status);
  }

  if (status === 404) {
    return new DriveGatewayError('NOT_FOUND', status);
  }

  if (status === 429 || status >= 500) {
    return new DriveGatewayError('UNAVAILABLE', status);
  }

  return new DriveGatewayError('REJECTED', status);
}

async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new DriveGatewayError('UNAVAILABLE');
  }
}

async function json(response: Response): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw googleFailure(response.status, body);
  }

  return body;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Google Drive API v3 com OAuth 2.0 (código de autorização + PKCE, acesso offline). */
export class GoogleDriveGateway extends DriveGateway {
  readonly mode = 'google';

  constructor(private readonly google: GoogleDriveConfig) {
    super();
  }

  authorizationUrl(state: string, codeChallenge: string): string {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');

    url.search = new URLSearchParams({
      client_id: this.google.clientId,
      redirect_uri: this.google.redirectUri,
      response_type: 'code',
      scope: DRIVE_SCOPE,
      // Acesso offline com novo token de atualização a cada conexão.
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'false',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    }).toString();

    return url.toString();
  }

  async exchangeCode(code: string, codeVerifier: string): Promise<DriveGrant> {
    const body = (await json(
      await call(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          code_verifier: codeVerifier,
          client_id: this.google.clientId,
          client_secret: this.google.clientSecret,
          redirect_uri: this.google.redirectUri,
          grant_type: 'authorization_code'
        })
      })
    )) as Record<string, unknown> | null;
    const refreshToken = text(body?.['refresh_token']);
    const accessToken = text(body?.['access_token']);

    if (refreshToken === null || accessToken === null) {
      throw new DriveGatewayError('REJECTED');
    }

    const about = (await json(
      await call(`https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      })
    )) as { user?: { emailAddress?: unknown } } | null;

    return {
      refreshToken,
      accountEmail: text(about?.user?.emailAddress)?.slice(0, 320) ?? 'conta Google',
      scopes: (text(body?.['scope']) ?? '').split(' ').filter(Boolean)
    };
  }

  async accessToken(refreshToken: string): Promise<string> {
    const body = (await json(
      await call(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          refresh_token: refreshToken,
          client_id: this.google.clientId,
          client_secret: this.google.clientSecret,
          grant_type: 'refresh_token'
        })
      })
    )) as Record<string, unknown> | null;
    const token = text(body?.['access_token']);

    if (token === null) {
      throw new DriveGatewayError('REJECTED');
    }

    return token;
  }

  async folderExists(accessToken: string, folderId: string): Promise<boolean> {
    const response = await call(
      `${FILES_URL}/${encodeURIComponent(folderId)}?fields=id,trashed,mimeType`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (response.status === 404) {
      return false;
    }

    const body = (await json(response)) as { trashed?: unknown; mimeType?: unknown } | null;

    // `trashed` também vale quando a pasta de cima foi para a lixeira.
    return body?.trashed !== true && body?.mimeType === FOLDER_MIME;
  }

  async createFolder(accessToken: string, name: string, parentId: string | null): Promise<string> {
    const body = (await json(
      await call(`${FILES_URL}?fields=id`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8'
        },
        body: JSON.stringify({
          name,
          mimeType: FOLDER_MIME,
          ...(parentId ? { parents: [parentId] } : {})
        })
      })
    )) as { id?: unknown } | null;
    const id = text(body?.id);

    if (id === null) {
      throw new DriveGatewayError('REJECTED');
    }

    return id;
  }

  /** Envio retomável: funciona para arquivos grandes (comprovantes de até 12 MB). */
  async upload(accessToken: string, input: DriveUploadInput): Promise<DriveUploaded> {
    const start = await call(`${UPLOAD_URL}?uploadType=resumable&fields=id,webViewLink`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': input.mimeType,
        'X-Upload-Content-Length': String(input.content.length)
      },
      body: JSON.stringify({
        name: input.name,
        parents: [input.parentId],
        description: input.description
      })
    });

    if (!start.ok) {
      throw googleFailure(start.status, await start.json().catch(() => null));
    }

    const session = start.headers.get('location');

    if (session === null || !session.startsWith('https://www.googleapis.com/')) {
      throw new DriveGatewayError('REJECTED', start.status);
    }

    const body = (await json(
      await call(session, {
        method: 'PUT',
        headers: { 'Content-Type': input.mimeType },
        body: new Uint8Array(input.content)
      })
    )) as { id?: unknown; webViewLink?: unknown } | null;
    const id = text(body?.id);

    if (id === null) {
      throw new DriveGatewayError('REJECTED');
    }

    const link = text(body?.webViewLink);

    return {
      id,
      webViewLink: link !== null && link.startsWith('https://') ? link.slice(0, 500) : null
    };
  }

  async deleteFile(accessToken: string, fileId: string): Promise<void> {
    const response = await call(`${FILES_URL}/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (response.ok || response.status === 404) {
      return;
    }

    throw googleFailure(response.status, await response.json().catch(() => null));
  }

  async revoke(refreshToken: string): Promise<void> {
    await call('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: refreshToken })
    }).catch(() => undefined);
  }
}

export function driveGatewayFor(config: AppConfig): DriveGateway {
  const values = config.values;

  switch (values.driveDriver) {
    case 'google':
      if (values.googleDrive === null) {
        throw new Error('Google Drive não configurado.');
      }

      return new GoogleDriveGateway(values.googleDrive);
    case 'outbox':
      return new OutboxDriveGateway(values.driveOutboxDir, driveRedirectUri(values.webOrigin));
    default:
      return new DisabledDriveGateway();
  }
}
