import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { type APIRequestContext, expect, type Locator, type Page } from '@playwright/test';
import { Client } from 'pg';

// Ambiente compartilhado com os scripts CommonJS do E2E (env.cjs).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ADMIN, ROOT, e2eDatabaseUrl } = require('../env.cjs') as {
  ADMIN: { email: string; password: string };
  ROOT: string;
  e2eDatabaseUrl: () => string;
};

export { ADMIN };

/**
 * Vigia a página durante o teste: erros de JavaScript e respostas 5xx da API são falhas.
 * Avisos de recurso 401/404 (ex.: "/me" sem login) fazem parte do fluxo normal.
 */
export function watch(page: Page): { problems: string[] } {
  const problems: string[] = [];

  page.on('pageerror', (error) => problems.push(`Erro de JavaScript: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() >= 500) {
      problems.push(`${response.status()} em ${new URL(response.url()).pathname}`);
    }
  });
  page.on('console', (message) => {
    const text = message.text();

    if (message.type() === 'error' && !text.startsWith('Failed to load resource')) {
      problems.push(`Console: ${text.slice(0, 200)}`);
    }
  });

  return { problems };
}

/** Nada pode criar rolagem lateral (390 px e 1280 px). */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );

  expect(overflow, 'a página não pode rolar para o lado').toBeLessThanOrEqual(1);
}

function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;

  for (const char of input.replace(/[\s=]/g, '').toUpperCase()) {
    value = (value << 5) | alphabet.indexOf(char);
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/** Código TOTP (RFC 6238, SHA-1, 6 dígitos, 30 s), como o aplicativo autenticador. */
export function totp(secret: string, at: Date = new Date()): string {
  const counter = Buffer.alloc(8);

  counter.writeBigUInt64BE(BigInt(Math.floor(at.getTime() / 30_000)));

  const digest = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = (digest[digest.length - 1] ?? 0) & 15;
  const code = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;

  return String(code).padStart(6, '0');
}

/**
 * Estado do administrador entre processos do Playwright (um teste que falha reinicia o
 * processo): segredo da segunda etapa e última janela de código usada, que não vale de novo.
 * Fica em `var/` (fora do Git) e o `prepare.cjs` apaga a cada execução.
 */
const STATE_FILE = path.join(ROOT, 'var', 'e2e-admin-mfa.json');

type MfaState = { secret: string; lastWindow: number };

function readState(): MfaState | null {
  return existsSync(STATE_FILE) ? (JSON.parse(readFileSync(STATE_FILE, 'utf8')) as MfaState) : null;
}

function writeState(state: MfaState): void {
  mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state));
}

/** Código de uma janela ainda não usada; se a atual já foi, espera a próxima. */
async function freshCode(state: MfaState): Promise<string> {
  let window = Math.floor(Date.now() / 30_000);

  if (window <= state.lastWindow) {
    await new Promise((resolve) =>
      setTimeout(resolve, (state.lastWindow + 1) * 30_000 - Date.now() + 250)
    );
    window = Math.floor(Date.now() / 30_000);
  }

  writeState({ ...state, lastWindow: window });

  return totp(state.secret, new Date(window * 30_000));
}

/** Ativa a segunda etapa do administrador do E2E pela API (uma vez por execução). */
export async function adminMfaSecret(request: APIRequestContext): Promise<string> {
  const saved = readState();

  if (saved) {
    return saved.secret;
  }

  const login = await request.post('/api/v1/auth/login', {
    data: { email: ADMIN.email, password: ADMIN.password }
  });

  expect(login.ok()).toBe(true);

  const { accessToken } = (await login.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const setup = await request.post('/api/v1/me/mfa/setup', {
    headers,
    data: { password: ADMIN.password }
  });

  expect(setup.ok()).toBe(true);

  const secret = ((await setup.json()) as { secret: string }).secret;
  const enable = await request.post('/api/v1/me/mfa/enable', {
    headers,
    data: { code: await freshCode({ secret, lastWindow: 0 }) }
  });

  expect(enable.ok()).toBe(true);

  return secret;
}

/** Entra pelo site; com segredo, responde à segunda etapa com um código ainda não usado. */
export async function signIn(
  page: Page,
  email: string,
  password: string,
  secret?: string
): Promise<void> {
  await page.goto('/entrar');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  if (secret) {
    const code = page.getByLabel(/Código/);

    await code.waitFor();
    await code.fill(await freshCode(readState() ?? { secret, lastWindow: 0 }));
    await page.getByRole('button', { name: 'Verificar' }).click();
  }

  await page.waitForURL((url) => !url.pathname.startsWith('/entrar'), { timeout: 20_000 });
}

/** Espera a tela terminar de carregar (sem "Carregando…"); o site consulta avisos sem parar. */
export async function settled(page: Page): Promise<void> {
  await expect(page.getByText(/^Carregando/)).toHaveCount(0);
}

/** Abre o primeiro produto com esse nome e põe no carrinho (com a página já carregada). */
export async function addToCart(
  page: Page,
  name: RegExp,
  options: { readonly signedIn?: boolean } = {}
): Promise<void> {
  await page.goto('/loja');
  await page.getByRole('link', { name }).first().click();

  // Com login, o site consulta os avisos sem parar e a rede nunca fica ociosa.
  if (options.signedIn) {
    await page.waitForLoadState('load');
    await settled(page);
  } else {
    await page.waitForLoadState('networkidle');
  }

  await page.getByRole('button', { name: /adicionar ao carrinho/i }).click();
  await expect(page.getByText('Adicionado ao carrinho')).toBeVisible();
}

/**
 * Marca o e-mail da conta como confirmado direto no banco do E2E (o link de confirmação vai
 * para o e-mail simulado). Usado onde a regra exige e-mail confirmado (DT-100).
 */
export async function confirmEmail(email: string): Promise<void> {
  const client = new Client({ connectionString: e2eDatabaseUrl() });

  await client.connect();

  try {
    await client.query(
      'UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE email = $1',
      [email.toLowerCase()]
    );
  } finally {
    await client.end();
  }
}

/**
 * Dá o papel Diretoria à conta direto no banco do E2E (no painel, só o administrador atribui
 * papéis, com MFA). A carteirinha da diretoria sai na primeira consulta (DT-077).
 */
export async function grantBoardRole(email: string): Promise<void> {
  const client = new Client({ connectionString: e2eDatabaseUrl() });

  await client.connect();

  try {
    await client.query(
      `INSERT INTO user_roles (id, user_id, role_id)
       SELECT gen_random_uuid(), u.id, r.id FROM users u, roles r
       WHERE u.email = $1 AND r.code = 'board'
       ON CONFLICT (user_id, role_id) DO NOTHING`,
      [email.toLowerCase()]
    );
  } finally {
    await client.end();
  }
}

/**
 * Escreve direto no banco do E2E, como uma tarefa automática ou um webhook fariam: serve
 * para provar que a mudança chega às telas abertas sem passar pela tela (DT-116).
 */
export async function sql(
  text: string,
  params: unknown[] = []
): Promise<Record<string, unknown>[]> {
  const client = new Client({ connectionString: e2eDatabaseUrl() });

  await client.connect();

  try {
    return (await client.query(text, params)).rows as Record<string, unknown>[];
  } finally {
    await client.end();
  }
}

/**
 * Texto que a pessoa vê na tela. O anunciador do leitor de tela (DT-106) repete avisos numa
 * região `.visually-hidden` por alguns segundos; o Playwright a conta como visível (1 px), então
 * `filter({ visible: true })` não basta: a região é excluída pela classe.
 */
export function shownText(page: Page, text: string | RegExp): Locator {
  return page.getByText(text).and(page.locator(':not(.visually-hidden)'));
}
