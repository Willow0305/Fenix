import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Único acesso pedido ao Google (DT-110): só os arquivos e pastas que o próprio sistema cria.
 * O sistema não vê nem mexe no resto do Drive do clube.
 */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export type DriveDocumentKind =
  | 'ACCOUNTABILITY_REPORT'
  | 'REPORT_CSV'
  | 'FINANCIAL_ATTACHMENT'
  | 'ATHLETE_DOCUMENT'
  | 'PAYMENT_RECEIPT'
  | 'PARTNER_DOCUMENT';

/** De quem são os dados pessoais do arquivo, para atender pedido de titular (DT-112). */
export type DriveSubjectKind = 'ATHLETE' | 'USER' | 'PARTNER';

export const DRIVE_ROOT_FOLDER = 'Fênix Vôlei - documentos do sistema';

/** Uma pasta por tipo de documento, dentro da pasta principal. */
export const DRIVE_FOLDERS: Record<DriveDocumentKind, string> = {
  ACCOUNTABILITY_REPORT: 'Prestação de contas',
  REPORT_CSV: 'Relatórios',
  FINANCIAL_ATTACHMENT: 'Comprovantes do Caixa',
  ATHLETE_DOCUMENT: 'Documentos de atletas',
  PAYMENT_RECEIPT: 'Comprovantes de pagamento',
  PARTNER_DOCUMENT: 'Documentos de parceiros'
};

/** Tempo para a pessoa autorizar na tela do Google e voltar ao painel. */
export const STATE_TTL_MS = 10 * 60_000;

/** Chave só para o "state" do OAuth, derivada da chave de dados (não reaproveita a mesma). */
export function stateKey(dataKey: Buffer): Buffer {
  return createHmac('sha256', dataKey).update('fenix:google-drive:state').digest();
}

function sign(key: Buffer, payload: string): string {
  return createHmac('sha256', key).update(`drive-state:${payload}`).digest('base64url');
}

/**
 * "state" do OAuth: quem pediu, até quando vale e um número aleatório, assinados. Volta do
 * Google pela barra de endereço; a API confere a assinatura, o prazo e se é a mesma pessoa.
 */
export function createState(
  key: Buffer,
  userId: string,
  now: Date,
  nonce: string = randomBytes(16).toString('base64url')
): string {
  const payload = `${userId}.${now.getTime() + STATE_TTL_MS}.${nonce}`;

  return `${payload}.${sign(key, payload)}`;
}

export type StateCheck =
  | { readonly ok: true; readonly nonce: string }
  | { readonly ok: false; readonly reason: 'INVALID' | 'EXPIRED' | 'OTHER_USER' };

export function verifyState(key: Buffer, state: string, userId: string, now: Date): StateCheck {
  const parts = state.split('.');

  if (parts.length !== 4) {
    return { ok: false, reason: 'INVALID' };
  }

  const [owner, expires, nonce, signature] = parts as [string, string, string, string];
  const expected = Buffer.from(sign(key, `${owner}.${expires}.${nonce}`));
  const given = Buffer.from(signature);

  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: 'INVALID' };
  }

  if (!/^\d+$/.test(expires) || Number(expires) < now.getTime()) {
    return { ok: false, reason: 'EXPIRED' };
  }

  if (owner !== userId) {
    return { ok: false, reason: 'OTHER_USER' };
  }

  return { ok: true, nonce };
}

/**
 * PKCE (RFC 7636): o verificador sai do mesmo número aleatório do "state", assinado com a
 * chave da API. Nada precisa ser guardado entre a ida ao Google e a volta.
 */
export function pkceVerifier(key: Buffer, nonce: string): string {
  return createHmac('sha256', key).update(`drive-pkce:${nonce}`).digest('base64url');
}

export function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

/** Nome de arquivo aceito no Drive e no disco: sem barras, controles ou espaços nas pontas. */
export function safeDriveFileName(name: string): string {
  const cleaned = [...name]
    .filter((char) => {
      const code = char.charCodeAt(0);

      return code >= 32 && code !== 127;
    })
    .join('')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');

  return (cleaned || 'documento').slice(0, 200);
}

/**
 * Mesma conta Google (e-mail sem diferença de maiúsculas). Ao reconectar a mesma conta, o
 * acesso anterior não é revogado: o Google revoga a autorização inteira, inclusive o novo.
 */
export function sameGoogleAccount(a: string | null | undefined, b: string): boolean {
  return typeof a === 'string' && a.trim().toLowerCase() === b.trim().toLowerCase();
}
