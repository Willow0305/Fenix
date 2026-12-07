/**
 * Política de segurança de conteúdo com nonce por requisição (R-05, DT-046). Scripts só
 * rodam com o nonce da página (`strict-dynamic` libera os que o próprio Next carrega);
 * nada de script embutido arbitrário. Estilos seguem com `unsafe-inline` por causa dos
 * atributos `style`. `unsafe-eval` e `ws:` só em desenvolvimento (recarregamento do Next).
 */
/**
 * Formulário de cartão do Mercado Pago (DT-079): o SDK é carregado pelo nosso código (o
 * `strict-dynamic` libera), os campos do cartão ficam em iframes dele e as bandeiras vêm do CDN.
 */
const MERCADO_PAGO = [
  'https://*.mercadopago.com',
  'https://*.mercadopago.com.br',
  'https://*.mercadolibre.com',
  'https://*.mercadolivre.com'
].join(' ');

/**
 * Transmissão ao vivo (DT-117): só o player do YouTube sem cookies (`youtube-nocookie`) em
 * iframe e as miniaturas das gravações. Nenhum script do YouTube roda na nossa página.
 */
const YOUTUBE_PLAYER = 'https://www.youtube-nocookie.com';
const YOUTUBE_THUMBNAILS = 'https://i.ytimg.com';

export function contentSecurityPolicy(nonce: string, isProduction: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isProduction ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: https://*.mlstatic.com ${MERCADO_PAGO} ${YOUTUBE_THUMBNAILS}`,
    "font-src 'self' data:",
    `connect-src 'self' https://api.mercadopago.com ${MERCADO_PAGO} https://*.mlstatic.com${isProduction ? '' : ' ws:'}`,
    `frame-src ${MERCADO_PAGO} ${YOUTUBE_PLAYER}`,
    // Service worker do app instalável (DT-059): só do próprio site.
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProduction ? ['upgrade-insecure-requests'] : [])
  ].join('; ');
}
