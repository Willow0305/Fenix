import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { backLabelFor, backTargetFor, hasOwnBackLink, isWithoutBack } from './back-navigation';
import { PUBLIC_NAV } from './site-nav';

const APP_DIR = join(__dirname, '..', 'app');

/** Todas as páginas do sistema: arquivo e endereço (grupos removidos, `[id]` → exemplo). */
function allPages(): { file: string; route: string }[] {
  const pages: { file: string; route: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name === 'page.tsx') {
        const segments = relative(APP_DIR, dir)
          .split(sep)
          .filter((segment) => segment !== '' && !/^\(.+\)$/.test(segment))
          .map((segment) => (/^\[.+\]$/.test(segment) ? 'exemplo' : segment));

        pages.push({ file: full, route: `/${segments.join('/')}` });
      }
    }
  };

  walk(APP_DIR);

  return pages;
}

const PAGES = allPages();
const ROUTES = new Set(PAGES.map((page) => page.route));
/** Destino é uma página que existe (com `[id]`, qualquer valor no lugar). */
const isPage = (href: string) =>
  ROUTES.has(href) ||
  PAGES.some(({ route }) => {
    const a = route.split('/');
    const b = href.split('/');

    return a.length === b.length && a.every((part, i) => part === 'exemplo' || part === b[i]);
  });

describe('navegação de volta (DT-122)', () => {
  it('encontra as páginas do sistema', () => {
    expect(PAGES.length).toBeGreaterThan(100);
  });

  it.each(PAGES.map(({ route, file }) => [route, file]))(
    '%s tem um jeito de voltar sem o botão do navegador',
    (route, file) => {
      if (isWithoutBack(route)) {
        expect(backTargetFor(route)).toBeNull();

        return;
      }

      if (hasOwnBackLink(route)) {
        // A própria página mostra o link (ou o caminho da loja, ou a ação da página offline).
        expect(readFileSync(file, 'utf8')).toMatch(/BackNav|BackLink|breadcrumbs|status-page/);

        return;
      }

      const target = backTargetFor(route);

      expect(target).not.toBeNull();
      expect(target?.label).toMatch(/^Voltar /);
      expect(isPage(target?.href ?? '')).toBe(true);
      expect(target?.href).not.toBe(route);
    }
  );

  it('sobe para a página de cima conhecida, com texto que diz o destino', () => {
    expect(backTargetFor('/admin/atletas/123')).toEqual({
      href: '/admin/atletas',
      label: 'Voltar aos atletas'
    });
    expect(backTargetFor('/admin/atletas')).toEqual({ href: '/admin', label: 'Voltar ao painel' });
    expect(backTargetFor('/admin/afiliacao/planos/9')).toEqual({
      href: '/admin/afiliacao/planos',
      label: 'Voltar aos planos de afiliação'
    });
    expect(backTargetFor('/admin/caixa/fechamentos')?.href).toBe('/admin/caixa');
    expect(backTargetFor('/admin/configuracoes/google-drive')?.label).toBe(
      'Voltar às configurações'
    );
    expect(backTargetFor('/minha-conta/pedidos/42')?.href).toBe('/minha-conta/pedidos');
    expect(backTargetFor('/minha-conta/seguranca')?.href).toBe('/minha-conta');
    expect(backTargetFor('/minha-conta')).toEqual({ href: '/', label: 'Voltar ao início' });
    // Sem página intermediária (`/validar`), sobe até o início.
    expect(backTargetFor('/validar/abc')?.href).toBe('/');
  });

  it('recuperação de senha volta para Entrar', () => {
    expect(backTargetFor('/recuperar-senha')?.href).toBe('/entrar');
    expect(backTargetFor('/redefinir-senha')?.href).toBe('/entrar');
  });

  it('ignora consulta, âncora e barra no fim', () => {
    expect(backTargetFor('/admin/atletas/1?aba=dados#documentos')?.href).toBe('/admin/atletas');
    expect(backTargetFor('/loja/pedido/')?.href).toBe('/loja');
  });

  it('menu principal, carrinho e Entrar ficam sem "Voltar" (estão no cabeçalho)', () => {
    for (const { href } of PUBLIC_NAV) {
      expect(backTargetFor(href)).toBeNull();
    }

    expect(PUBLIC_NAV.map((item) => item.href)).toEqual(
      expect.arrayContaining(['/sobre', '/times', '/noticias', '/eventos', '/loja', '/contato'])
    );
    expect(backTargetFor('/loja/carrinho')).toBeNull();
    expect(backTargetFor('/entrar')).toBeNull();
    // Subpáginas continuam com o link.
    expect(backTargetFor('/noticias/uma-noticia')?.href).toBe('/noticias');
    expect(backTargetFor('/forum/regras')?.href).toBe('/forum');
    expect(backTargetFor('/cadastro')?.href).toBe('/');
  });

  it('páginas iniciais e páginas com destino próprio não recebem o link automático', () => {
    expect(backTargetFor('/')).toBeNull();
    expect(backTargetFor('/admin/')).toBeNull();
    expect(backTargetFor('/forum/topicos/1')).toBeNull();
    expect(backTargetFor('/parceiros/servicos/1')).toBeNull();
    expect(backTargetFor('/loja/camisa-oficial')).toBeNull();
    expect(backTargetFor('/loja/carrinho')).toBeNull();
    expect(backTargetFor('/imprimir/carteirinha/1')).toBeNull();
    // `/loja/pedido` é página comum, com o link automático.
    expect(backTargetFor('/loja/pedido')?.href).toBe('/loja');
  });

  it('texto de destino conhecido para as páginas que montam o próprio link', () => {
    expect(backLabelFor('/forum')).toBe('Voltar ao fórum');
    expect(backLabelFor('/loja/')).toBe('Voltar à loja');
    expect(backLabelFor('/desconhecido')).toBe('Voltar');
  });
});
