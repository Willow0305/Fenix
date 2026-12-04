import { loadAppConfig } from '../../../common/config/app-config';
import {
  createState,
  pkceChallenge,
  pkceVerifier,
  safeDriveFileName,
  sameGoogleAccount,
  STATE_TTL_MS,
  stateKey,
  verifyState
} from './drive-rules';

describe('Google Drive: autorização (DT-110)', () => {
  const key = stateKey(Buffer.alloc(32, 7));
  const user = '7d0f5a8e-3a3c-4c55-9b9e-2d1f0a9c1e11';
  const now = new Date('2026-12-03T12:00:00Z');

  it('aceita o "state" de quem pediu, dentro do prazo', () => {
    const state = createState(key, user, now, 'abc');

    expect(verifyState(key, state, user, new Date(now.getTime() + 60_000))).toEqual({
      ok: true,
      nonce: 'abc'
    });
  });

  it('recusa vencido, de outra pessoa, adulterado ou malformado', () => {
    const state = createState(key, user, now, 'abc');
    const later = new Date(now.getTime() + STATE_TTL_MS + 1);
    const [owner, expires, nonce, sig] = state.split('.') as [string, string, string, string];

    expect(verifyState(key, state, user, later)).toEqual({ ok: false, reason: 'EXPIRED' });
    expect(verifyState(key, state, 'outra-pessoa', now)).toEqual({
      ok: false,
      reason: 'OTHER_USER'
    });
    expect(
      verifyState(key, `${owner}.${Number(expires) + 1e9}.${nonce}.${sig}`, user, now)
    ).toEqual({ ok: false, reason: 'INVALID' });
    expect(verifyState(stateKey(Buffer.alloc(32, 8)), state, user, now)).toEqual({
      ok: false,
      reason: 'INVALID'
    });
    expect(verifyState(key, 'qualquer-coisa', user, now)).toEqual({
      ok: false,
      reason: 'INVALID'
    });
  });

  it('PKCE: verificador válido (43 caracteres) e desafio S256', () => {
    const verifier = pkceVerifier(key, 'abc');

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(pkceVerifier(key, 'abc')).toBe(verifier);
    expect(pkceVerifier(key, 'abd')).not.toBe(verifier);
    // Exemplo do apêndice B da RFC 7636.
    expect(pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('nome de arquivo sem barras nem controles', () => {
    expect(safeDriveFileName('../relatório/março\u0000.csv')).toBe('-relatório-março.csv');
    expect(safeDriveFileName('   ')).toBe('documento');
    expect(safeDriveFileName('a'.repeat(300))).toHaveLength(200);
  });
});

describe('Google Drive: configuração', () => {
  const base = { NODE_ENV: 'test' };

  it('fora de produção simula o Drive numa pasta local', () => {
    expect(loadAppConfig(base)).toMatchObject({ driveDriver: 'outbox', googleDrive: null });
  });

  it('o modo google exige o cliente OAuth e volta para a página do painel', () => {
    const google = {
      ...base,
      DRIVE_DRIVER: 'google',
      WEB_ORIGIN: 'https://fenix.example'
    };

    expect(() => loadAppConfig(google)).toThrow('GOOGLE_CLIENT_ID');
    expect(() =>
      loadAppConfig({ ...google, GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 's' })
    ).toThrow('apps.googleusercontent.com');
    expect(
      loadAppConfig({
        ...google,
        GOOGLE_CLIENT_ID: '123-abc.apps.googleusercontent.com',
        GOOGLE_CLIENT_SECRET: 'segredo'
      }).googleDrive
    ).toEqual({
      clientId: '123-abc.apps.googleusercontent.com',
      clientSecret: 'segredo',
      redirectUri: 'https://fenix.example/admin/configuracoes/google-drive'
    });
  });

  it('em produção começa desligado e recusa a simulação sem opt-in', () => {
    const production = {
      NODE_ENV: 'production',
      AUTH_ACCESS_TOKEN_SECRET: 'x'.repeat(40),
      DATA_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
      WEB_ORIGIN: 'https://fenix.example',
      STORAGE_DRIVER: 's3',
      S3_BUCKET: 'b',
      MAIL_DRIVER: 'smtp',
      SMTP_HOST: 'smtp.example'
    };

    expect(loadAppConfig(production).driveDriver).toBe('off');
    expect(() => loadAppConfig({ ...production, DRIVE_DRIVER: 'outbox' })).toThrow(
      'ALLOW_LOCAL_ADAPTERS_IN_PRODUCTION'
    );
  });
});

describe('Google Drive: reconectar a mesma conta', () => {
  it('compara o e-mail sem diferença de maiúsculas nem espaços', () => {
    expect(sameGoogleAccount('Clube@Gmail.com', ' clube@gmail.com')).toBe(true);
    expect(sameGoogleAccount('clube@gmail.com', 'outra@gmail.com')).toBe(false);
    expect(sameGoogleAccount(null, 'clube@gmail.com')).toBe(false);
    expect(sameGoogleAccount(undefined, 'clube@gmail.com')).toBe(false);
  });
});
