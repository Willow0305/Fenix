export interface NavItem {
  readonly href: string;
  readonly label: string;
}

/**
 * Menu principal do site. Também decide onde não aparece o "Voltar" (DT-122): as páginas
 * deste menu já estão a um toque no cabeçalho.
 */
export const PUBLIC_NAV: readonly NavItem[] = [
  { href: '/', label: 'Início' },
  { href: '/sobre', label: 'Sobre' },
  { href: '/times', label: 'Times' },
  { href: '/noticias', label: 'Notícias' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/loja', label: 'Loja' },
  { href: '/parceiros', label: 'Parceiros' },
  { href: '/forum', label: 'Fórum' },
  { href: '/contato', label: 'Contato' }
];
