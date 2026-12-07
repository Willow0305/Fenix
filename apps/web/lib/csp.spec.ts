import { contentSecurityPolicy } from './csp';

describe('contentSecurityPolicy', () => {
  it('em produção só aceita script com o nonce da página', () => {
    const policy = contentSecurityPolicy('abc123', true);

    expect(policy).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic';");
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain('upgrade-insecure-requests');
  });

  it('libera só o Mercado Pago para o formulário de cartão (DT-079)', () => {
    const policy = contentSecurityPolicy('abc123', true);

    expect(policy).toContain('frame-src https://*.mercadopago.com');
    expect(policy).toMatch(/connect-src 'self' https:\/\/api\.mercadopago\.com/);
    expect(policy).not.toContain('frame-src *');
  });

  it('libera só o player sem cookies do YouTube e as miniaturas (DT-117)', () => {
    const policy = contentSecurityPolicy('abc123', true);
    const frames = /frame-src ([^;]*)/.exec(policy)?.[1] ?? '';

    expect(frames).toContain('https://www.youtube-nocookie.com');
    expect(frames).not.toMatch(/https:\/\/(www\.)?youtube\.com/);
    expect(policy).toMatch(/img-src [^;]*https:\/\/i\.ytimg\.com/);
    expect(policy).not.toMatch(/script-src[^;]*youtube/);
  });

  it('em desenvolvimento libera eval e websocket do recarregamento', () => {
    const policy = contentSecurityPolicy('abc123', false);

    expect(policy).toContain("'nonce-abc123' 'strict-dynamic' 'unsafe-eval'");
    expect(policy).toMatch(/connect-src 'self' [^;]* ws:/);
    expect(policy).not.toContain('upgrade-insecure-requests');
  });
});
