import { networkInterfaces } from 'node:os';
import { isAbsolute } from 'node:path';

import { Injectable } from '@nestjs/common';

export type StorageDriver = 'local' | 's3';
export type MailDriver = 'outbox' | 'smtp';
/** `off` desliga o canal; `outbox` grava em arquivo (teste); `cloud` envia pela Meta (DT-048). */
export type WhatsAppDriver = 'off' | 'outbox' | 'cloud';
/**
 * Google Drive do clube (DT-118): `off` desliga; `outbox` simula a conexão e grava os arquivos
 * numa pasta local (teste); `google` usa a conta Google autorizada pela administração.
 */
export type DriveDriver = 'off' | 'outbox' | 'google';

/** Cliente OAuth do Google (tipo "Aplicativo da Web") criado no Google Cloud do clube. */
export interface GoogleDriveConfig {
  readonly clientId: string;
  readonly clientSecret: string;
  /** Página do painel para onde o Google devolve a pessoa (cadastrada no Google Cloud). */
  readonly redirectUri: string;
}

/** PIX automático (DT-071): desligado, simulado (só fora de produção) ou Mercado Pago. */
export type PixProviderName = 'off' | 'sandbox' | 'mercadopago';

/** Cartão pelo site (DT-079): mesmo intermediário do PIX, com chave pública para o formulário. */
export interface CardConfig {
  readonly provider: PixProviderName;
  readonly accessToken: string | null;
  /** Chave pública do Mercado Pago (vai para o navegador; não é segredo). */
  readonly publicKey: string | null;
  readonly webhookSecret: string | null;
  readonly notificationUrl: string | null;
}

export interface PixConfig {
  readonly provider: PixProviderName;
  /** Mercado Pago: token de acesso e segredo de assinatura do webhook. */
  readonly accessToken: string | null;
  readonly webhookSecret: string | null;
  /** Endereço público do webhook enviado ao intermediário; sem ele, só a conferência periódica. */
  readonly notificationUrl: string | null;
}

export interface S3StorageConfig {
  readonly bucket: string;
  readonly region: string;
  /** Endereço do serviço compatível (MinIO, R2…); vazio usa a AWS. */
  readonly endpoint: string | null;
  readonly forcePathStyle: boolean;
  /** Sem chaves, usa as credenciais do ambiente (ex.: papel da máquina na AWS). */
  readonly accessKeyId: string | null;
  readonly secretAccessKey: string | null;
  /** Criptografia no servidor do provedor (AES-256); desligue só se ele não suportar. */
  readonly serverSideEncryption: boolean;
}

export interface SmtpConfig {
  readonly host: string;
  readonly port: number;
  /** TLS desde a conexão (porta 465); `false` usa STARTTLS obrigatório. */
  readonly secure: boolean;
  readonly user: string | null;
  readonly password: string | null;
}

export interface WhatsAppCloudConfig {
  readonly phoneNumberId: string;
  readonly accessToken: string;
  /** Modelo de mensagem aprovado na Meta, com 4 variáveis: nome, título, texto e link. */
  readonly templateName: string;
  readonly templateLanguage: string;
  readonly apiVersion: string;
}

/** Em produção, só o endereço oficial; em desenvolvimento, também o site pela rede local. */
export function trustedOriginsFor(
  isProduction: boolean,
  webOrigin: string,
  env: NodeJS.ProcessEnv,
  hosts?: readonly string[]
): string[] {
  return isProduction ? [webOrigin] : devTrustedOrigins(webOrigin, env, hosts);
}

/** Origens de desenvolvimento: o mesmo site pelo IP de rede deste computador e as extras. */
export function devTrustedOrigins(
  webOrigin: string,
  env: NodeJS.ProcessEnv,
  hosts: readonly string[] = localNetworkHosts()
): string[] {
  const base = new URL(webOrigin);
  const port = base.port ? `:${base.port}` : '';
  const extra = (env['DEV_ALLOWED_ORIGINS'] ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);

  return [
    ...new Set([
      webOrigin,
      ...[...hosts, ...extra].map((host) => `${base.protocol}//${host}${port}`)
    ])
  ];
}

function localNetworkHosts(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((net) => net !== undefined && net.family === 'IPv4' && !net.internal)
    .map((net) => net?.address ?? '')
    .filter(Boolean);
}

/**
 * Configuração tipada lida do ambiente. Fora de produção existem padrões inertes para
 * permitir testes e desenvolvimento; em produção os segredos são obrigatórios.
 */
export interface AppConfigValues {
  readonly nodeEnv: string;
  readonly isProduction: boolean;
  readonly webOrigin: string;
  /**
   * Origens aceitas nas rotas com cookie (CSRF) e no CORS. Em produção, só `webOrigin`. Em
   * desenvolvimento, também o site aberto pelo IP de rede deste computador (celular na mesma
   * rede) e o que vier em `DEV_ALLOWED_ORIGINS`.
   */
  readonly trustedOrigins: readonly string[];
  readonly accessTokenSecret: string;
  readonly accessTokenTtlSeconds: number;
  readonly dataEncryptionKey: Buffer;
  readonly storageDriver: StorageDriver;
  readonly storageLocalDir: string;
  readonly s3: S3StorageConfig | null;
  readonly mailDriver: MailDriver;
  readonly mailOutboxDir: string;
  readonly mailFrom: string;
  readonly smtp: SmtpConfig | null;
  readonly whatsappDriver: WhatsAppDriver;
  readonly whatsappOutboxDir: string;
  readonly whatsappCloud: WhatsAppCloudConfig | null;
  readonly pix: PixConfig;
  readonly card: CardConfig;
  readonly driveDriver: DriveDriver;
  readonly driveOutboxDir: string;
  readonly googleDrive: GoogleDriveConfig | null;
  readonly allowLocalAdaptersInProduction: boolean;
  /** Proxies confiáveis para o IP real (`trust proxy` do Express). */
  readonly trustProxy: string;
  /** Rota do site que descarta o cache das páginas públicas (DT-041); null desliga. */
  /** Uma URL por instância do site: cada uma guarda o próprio cache (DT-116). */
  readonly siteRevalidate: { readonly urls: readonly string[]; readonly secret: string } | null;
}

const DEV_ACCESS_SECRET = 'development-only-access-token-secret-change-me';
const DEV_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');

function readString(env: NodeJS.ProcessEnv, key: string, fallback: string | undefined): string {
  const value = env[key];

  if (value !== undefined && value.trim() !== '') {
    return value.trim();
  }

  if (fallback === undefined) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${key}.`);
  }

  return fallback;
}

/**
 * Quem pode informar o IP real. Aceita os nomes do Express (`loopback`, `uniquelocal`…),
 * IPs e faixas CIDR separados por vírgula. Padrão: só a própria máquina.
 */
export function loadTrustProxy(env: NodeJS.ProcessEnv): string {
  const value = readString(env, 'TRUST_PROXY', 'loopback');

  if (!/^[a-z0-9.:/]+(\s*,\s*[a-z0-9.:/]+)*$/i.test(value)) {
    throw new Error('TRUST_PROXY inválido: use nomes (loopback, uniquelocal), IPs ou faixas CIDR.');
  }

  return value;
}

/** Serviço na rede interna (nome de contêiner ou IP privado): o tráfego não sai da máquina. */
export function isInternalHost(url: string): boolean {
  const host = new URL(url).hostname;

  return !host.includes('.') || /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
}

/** Configuração S3; também usada pelo comando de migração dos arquivos locais. */
export function loadS3(env: NodeJS.ProcessEnv, isProduction: boolean): S3StorageConfig {
  const endpoint = env['S3_ENDPOINT']?.trim() || null;

  if (endpoint && isProduction && !endpoint.startsWith('https://') && !isInternalHost(endpoint)) {
    throw new Error('Em produção, S3_ENDPOINT público deve usar https://.');
  }

  const accessKeyId = env['S3_ACCESS_KEY_ID']?.trim() || null;
  const secretAccessKey = env['S3_SECRET_ACCESS_KEY'] || null;

  if ((accessKeyId === null) !== (secretAccessKey === null)) {
    throw new Error('Informe S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY juntos.');
  }

  return {
    bucket: readString(env, 'S3_BUCKET', undefined),
    region: readString(env, 'S3_REGION', 'us-east-1'),
    endpoint,
    forcePathStyle: readString(env, 'S3_FORCE_PATH_STYLE', endpoint ? 'true' : 'false') === 'true',
    accessKeyId,
    secretAccessKey,
    serverSideEncryption: env['S3_SERVER_SIDE_ENCRYPTION'] !== 'off'
  };
}

function loadSmtp(env: NodeJS.ProcessEnv): SmtpConfig {
  const port = Number(readString(env, 'SMTP_PORT', '587'));

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('SMTP_PORT inválida.');
  }

  const user = env['SMTP_USER']?.trim() || null;
  const password = env['SMTP_PASSWORD'] || null;

  if ((user === null) !== (password === null)) {
    throw new Error('Informe SMTP_USER e SMTP_PASSWORD juntos.');
  }

  return {
    host: readString(env, 'SMTP_HOST', undefined),
    port,
    secure: readString(env, 'SMTP_SECURE', port === 465 ? 'true' : 'false') === 'true',
    user,
    password
  };
}

function loadPix(env: NodeJS.ProcessEnv, isProduction: boolean): PixConfig {
  const provider = readString(env, 'PIX_PROVIDER', isProduction ? 'off' : 'sandbox');

  if (provider !== 'off' && provider !== 'sandbox' && provider !== 'mercadopago') {
    throw new Error('PIX_PROVIDER suportado: off, sandbox ou mercadopago.');
  }

  if (provider === 'sandbox' && isProduction) {
    throw new Error('PIX_PROVIDER=sandbox simula pagamentos e não pode ser usado em produção.');
  }

  const notificationUrl = env['PIX_NOTIFICATION_URL'] || null;

  if (notificationUrl && isProduction && !notificationUrl.startsWith('https://')) {
    throw new Error('PIX_NOTIFICATION_URL deve usar https em produção.');
  }

  return {
    provider,
    accessToken:
      provider === 'mercadopago' ? readString(env, 'MERCADOPAGO_ACCESS_TOKEN', undefined) : null,
    webhookSecret:
      provider === 'mercadopago' ? readString(env, 'MERCADOPAGO_WEBHOOK_SECRET', undefined) : null,
    notificationUrl
  };
}

function loadCard(env: NodeJS.ProcessEnv, isProduction: boolean): CardConfig {
  const provider = readString(env, 'CARD_PROVIDER', isProduction ? 'off' : 'sandbox');

  if (provider !== 'off' && provider !== 'sandbox' && provider !== 'mercadopago') {
    throw new Error('CARD_PROVIDER suportado: off, sandbox ou mercadopago.');
  }

  if (provider === 'sandbox' && isProduction) {
    throw new Error('CARD_PROVIDER=sandbox simula pagamentos e não pode ser usado em produção.');
  }

  const notificationUrl = env['CARD_NOTIFICATION_URL'] || null;

  if (notificationUrl && isProduction && !notificationUrl.startsWith('https://')) {
    throw new Error('CARD_NOTIFICATION_URL deve usar https em produção.');
  }

  const real = provider === 'mercadopago';

  return {
    provider,
    accessToken: real ? readString(env, 'MERCADOPAGO_ACCESS_TOKEN', undefined) : null,
    publicKey: real ? readString(env, 'MERCADOPAGO_PUBLIC_KEY', undefined) : null,
    webhookSecret: real ? readString(env, 'MERCADOPAGO_WEBHOOK_SECRET', undefined) : null,
    notificationUrl
  };
}

/** Endereço de retorno do Google: página do painel no próprio site (DT-118). */
export function driveRedirectUri(webOrigin: string): string {
  return `${webOrigin.replace(/\/$/, '')}/admin/configuracoes/google-drive`;
}

function loadGoogleDrive(
  env: NodeJS.ProcessEnv,
  isProduction: boolean,
  webOrigin: string
): GoogleDriveConfig {
  const clientId = readString(env, 'GOOGLE_CLIENT_ID', undefined);
  const redirectUri = readString(env, 'GOOGLE_DRIVE_REDIRECT_URI', driveRedirectUri(webOrigin));

  if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    throw new Error('GOOGLE_CLIENT_ID deve terminar em .apps.googleusercontent.com.');
  }

  if (isProduction && !redirectUri.startsWith('https://')) {
    throw new Error('GOOGLE_DRIVE_REDIRECT_URI deve usar https em produção.');
  }

  return {
    clientId,
    clientSecret: readString(env, 'GOOGLE_CLIENT_SECRET', undefined),
    redirectUri
  };
}

function loadWhatsAppCloud(env: NodeJS.ProcessEnv): WhatsAppCloudConfig {
  const phoneNumberId = readString(env, 'WHATSAPP_PHONE_NUMBER_ID', undefined);
  const apiVersion = readString(env, 'WHATSAPP_API_VERSION', 'v23.0');

  if (!/^\d{5,30}$/.test(phoneNumberId)) {
    throw new Error('WHATSAPP_PHONE_NUMBER_ID deve conter só números.');
  }

  if (!/^v\d+\.\d+$/.test(apiVersion)) {
    throw new Error('WHATSAPP_API_VERSION deve ter o formato v23.0.');
  }

  return {
    phoneNumberId,
    accessToken: readString(env, 'WHATSAPP_ACCESS_TOKEN', undefined),
    templateName: readString(env, 'WHATSAPP_TEMPLATE_NAME', 'fenix_aviso'),
    templateLanguage: readString(env, 'WHATSAPP_TEMPLATE_LANGUAGE', 'pt_BR'),
    apiVersion
  };
}

/**
 * Endereços do descarte de cache do site. Com mais de uma instância do site, cada uma tem o
 * próprio cache: `SITE_REVALIDATE_URLS` lista a base de cada uma, separadas por vírgula.
 * Sem a lista, vale `WEB_INTERNAL_URL` (uma instância).
 */
export function siteRevalidateUrls(env: NodeJS.ProcessEnv): string[] {
  const listed = (env['SITE_REVALIDATE_URLS'] ?? '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter((item) => item !== '');
  const bases =
    listed.length > 0 ? listed : [readString(env, 'WEB_INTERNAL_URL', 'http://127.0.0.1:3000')];

  for (const base of bases) {
    if (!/^https?:\/\/[^\s/]+/.test(base)) {
      throw new Error(
        'SITE_REVALIDATE_URLS inválido: use endereços http(s) separados por vírgula.'
      );
    }
  }

  return [...new Set(bases)].map((base) => `${base}/api/site-revalidate`);
}

export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfigValues {
  const nodeEnv = env['NODE_ENV'] ?? 'development';
  const isProduction = nodeEnv === 'production';
  const devFallback = <T>(value: T): T | undefined => (isProduction ? undefined : value);

  const accessTokenSecret = readString(
    env,
    'AUTH_ACCESS_TOKEN_SECRET',
    devFallback(DEV_ACCESS_SECRET)
  );

  if (accessTokenSecret.length < 32) {
    throw new Error('AUTH_ACCESS_TOKEN_SECRET deve ter ao menos 32 caracteres.');
  }

  const rawKey = readString(env, 'DATA_ENCRYPTION_KEY', devFallback(DEV_ENCRYPTION_KEY));
  const dataEncryptionKey = Buffer.from(rawKey, 'base64');

  if (dataEncryptionKey.length !== 32) {
    throw new Error('DATA_ENCRYPTION_KEY deve conter 32 bytes em base64.');
  }

  const storageDriver = readString(env, 'STORAGE_DRIVER', 'local');
  const mailDriver = readString(env, 'MAIL_DRIVER', 'outbox');

  if (storageDriver !== 'local' && storageDriver !== 's3') {
    throw new Error('STORAGE_DRIVER suportado: local ou s3.');
  }

  if (mailDriver !== 'outbox' && mailDriver !== 'smtp') {
    throw new Error('MAIL_DRIVER suportado: outbox ou smtp.');
  }

  const whatsappDriver = readString(env, 'WHATSAPP_DRIVER', isProduction ? 'off' : 'outbox');

  if (whatsappDriver !== 'off' && whatsappDriver !== 'outbox' && whatsappDriver !== 'cloud') {
    throw new Error('WHATSAPP_DRIVER suportado: off, outbox ou cloud.');
  }

  const driveDriver = readString(env, 'DRIVE_DRIVER', isProduction ? 'off' : 'outbox');

  if (driveDriver !== 'off' && driveDriver !== 'outbox' && driveDriver !== 'google') {
    throw new Error('DRIVE_DRIVER suportado: off, outbox ou google.');
  }

  const smtp = mailDriver === 'smtp' ? loadSmtp(env) : null;
  const whatsappCloud = whatsappDriver === 'cloud' ? loadWhatsAppCloud(env) : null;
  const allowLocalAdaptersInProduction = env['ALLOW_LOCAL_ADAPTERS_IN_PRODUCTION'] === 'true';
  const storageLocalDir = readString(env, 'STORAGE_LOCAL_DIR', 'var/storage');

  // Em produção os arquivos vivem num volume persistente, nunca na pasta da aplicação.
  if (isProduction && storageDriver === 'local' && !isAbsolute(storageLocalDir)) {
    throw new Error(
      'Em produção, STORAGE_LOCAL_DIR deve ser um caminho absoluto (volume persistente).'
    );
  }

  // Arquivos ainda só têm adaptador local; e-mail, WhatsApp e Drive em arquivo não entregam nada.
  const usesLocalAdapter =
    storageDriver === 'local' ||
    mailDriver === 'outbox' ||
    whatsappDriver === 'outbox' ||
    driveDriver === 'outbox';

  if (isProduction && usesLocalAdapter && !allowLocalAdaptersInProduction) {
    throw new Error(
      'Adaptadores locais de arquivo, e-mail, WhatsApp ou Drive não são permitidos em produção sem ALLOW_LOCAL_ADAPTERS_IN_PRODUCTION=true.'
    );
  }

  const webOrigin = readString(env, 'WEB_ORIGIN', devFallback('http://localhost:3000'));

  return {
    nodeEnv,
    isProduction,
    webOrigin,
    trustedOrigins: trustedOriginsFor(isProduction, webOrigin, env),
    accessTokenSecret,
    accessTokenTtlSeconds: 15 * 60,
    dataEncryptionKey,
    storageDriver,
    storageLocalDir,
    s3: storageDriver === 's3' ? loadS3(env, isProduction) : null,
    mailDriver,
    mailOutboxDir: readString(env, 'MAIL_OUTBOX_DIR', 'var/mail-outbox'),
    mailFrom: readString(env, 'MAIL_FROM', 'Fênix Vôlei <nao-responda@fenix.example>'),
    smtp,
    whatsappDriver,
    whatsappOutboxDir: readString(env, 'WHATSAPP_OUTBOX_DIR', 'var/whatsapp-outbox'),
    whatsappCloud,
    pix: loadPix(env, isProduction),
    card: loadCard(env, isProduction),
    driveDriver,
    driveOutboxDir: readString(env, 'DRIVE_OUTBOX_DIR', 'var/drive-outbox'),
    googleDrive: driveDriver === 'google' ? loadGoogleDrive(env, isProduction, webOrigin) : null,
    siteRevalidate: env['SITE_REVALIDATE_SECRET']
      ? { urls: siteRevalidateUrls(env), secret: env['SITE_REVALIDATE_SECRET'] }
      : null,
    allowLocalAdaptersInProduction,
    trustProxy: loadTrustProxy(env)
  };
}

@Injectable()
export class AppConfig {
  readonly values: AppConfigValues = loadAppConfig();
}
