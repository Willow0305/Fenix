/**
 * Navegação de volta (DT-122): toda página tem um link "Voltar" para a página de cima, no
 * mesmo lugar (acima do título), menos as iniciais de cada área, as do menu principal do site,
 * o carrinho e Entrar. O destino segue a hierarquia dos endereços, não o histórico do
 * navegador: funciona também em quem chegou por um link direto, um QR ou uma nova aba.
 */
import { PUBLIC_NAV } from './site-nav';

export interface BackTarget {
  readonly href: string;
  /** Texto completo do link, por exemplo "Voltar aos atletas". */
  readonly label: string;
}

/** Páginas que servem de destino, com o texto do link que leva até elas. */
const BACK_LABELS: Readonly<Record<string, string>> = {
  // Site e área do cliente.
  '/': 'Voltar ao início',
  '/entrar': 'Voltar para Entrar',
  '/eventos': 'Voltar aos eventos',
  '/forum': 'Voltar ao fórum',
  '/loja': 'Voltar à loja',
  '/minha-conta': 'Voltar para Minha conta',
  '/minha-conta/pedidos': 'Voltar aos pedidos',
  '/minha-conta/carteirinhas': 'Voltar às carteirinhas',
  '/noticias': 'Voltar às notícias',
  '/parceiros': 'Voltar aos parceiros',
  '/seletivas': 'Voltar às seletivas',

  // Painel administrativo.
  '/admin': 'Voltar ao painel',
  '/admin/afiliacao': 'Voltar para Afiliação',
  '/admin/afiliacao/planos': 'Voltar aos planos de afiliação',
  '/admin/atletas': 'Voltar aos atletas',
  '/admin/caixa': 'Voltar ao Caixa Fênix',
  '/admin/carteirinhas': 'Voltar às carteirinhas',
  '/admin/configuracoes': 'Voltar às configurações',
  '/admin/mensalidades': 'Voltar às mensalidades',
  '/admin/noticias': 'Voltar às notícias',
  '/admin/parceiros': 'Voltar aos parceiros',
  '/admin/pedidos': 'Voltar aos pedidos',
  '/admin/planos': 'Voltar aos planos',
  '/admin/produtos': 'Voltar aos produtos',
  '/admin/remessas': 'Voltar às remessas',
  '/admin/repasses': 'Voltar aos repasses',
  '/admin/seletivas': 'Voltar às seletivas'
};

/**
 * Páginas sem "Voltar": as iniciais de cada área, as do menu principal do site, o carrinho e
 * Entrar, que já estão a um toque no cabeçalho (pedido do responsável em 2026-12-07).
 */
const WITHOUT_BACK: ReadonlySet<string> = new Set([
  '/admin',
  ...PUBLIC_NAV.map((item) => item.href),
  '/loja/carrinho',
  '/entrar'
]);

/**
 * Páginas cujo destino não sai do endereço: a própria página mostra o link (`BackLink`) com o
 * destino certo, porque ele depende dos dados (a categoria do tópico, o parceiro do serviço) ou
 * de quem abriu (o termo impresso pela diretoria ou pelo site). A loja mostra o caminho
 * "Loja / categoria / produto" no lugar do link. A página sem internet já oferece a ação dela.
 */
const OWN_BACK: readonly RegExp[] = [
  /^\/forum\/topicos\/[^/]+$/,
  /^\/parceiros\/servicos\/[^/]+$/,
  /^\/loja\/(?!carrinho$|pedido$)[^/]+$/,
  /^\/imprimir\//,
  /^\/offline$/
];

/** Destinos que não são o endereço de cima. */
const PARENT_OVERRIDES: readonly (readonly [RegExp, string])[] = [
  [/^\/(recuperar-senha|redefinir-senha)$/, '/entrar']
];

function normalize(pathname: string): string {
  const bare = pathname.split(/[?#]/)[0] ?? '/';
  const trimmed = bare.length > 1 ? bare.replace(/\/+$/, '') : bare;

  return trimmed === '' ? '/' : trimmed;
}

/** Página do menu principal, inicial de área, carrinho ou Entrar: sem "Voltar". */
export function isWithoutBack(pathname: string): boolean {
  return WITHOUT_BACK.has(normalize(pathname));
}

/** A página mostra o próprio link de volta (ou não precisa de um). */
export function hasOwnBackLink(pathname: string): boolean {
  const path = normalize(pathname);

  return OWN_BACK.some((pattern) => pattern.test(path));
}

/**
 * Para onde volta a página em `pathname`: sobe pelos segmentos do endereço até a primeira
 * página de destino conhecida. Nulo nas páginas sem "Voltar" e nas que mostram o próprio link.
 */
export function backTargetFor(pathname: string): BackTarget | null {
  const path = normalize(pathname);

  if (WITHOUT_BACK.has(path) || hasOwnBackLink(path)) {
    return null;
  }

  const override = PARENT_OVERRIDES.find(([pattern]) => pattern.test(path));

  if (override) {
    const href = override[1];

    return { href, label: BACK_LABELS[href] ?? 'Voltar' };
  }

  const segments = path.split('/').filter(Boolean);

  for (let size = segments.length - 1; size >= 0; size -= 1) {
    const href = `/${segments.slice(0, size).join('/')}`;
    const label = BACK_LABELS[href];

    if (label !== undefined) {
      return { href, label };
    }
  }

  return null;
}

/** Texto do link para um destino conhecido (usado pelas páginas que montam o próprio link). */
export function backLabelFor(href: string): string {
  return BACK_LABELS[normalize(href)] ?? 'Voltar';
}
