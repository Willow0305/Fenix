import { fireEvent, render, screen } from '@testing-library/react';

import { recordNavigation, resetNavigationHistory } from '../lib/navigation-history';
import { AutoBackLink, BackLink } from './back-link';

const back = jest.fn();
let pathname = '/admin/atletas/1';

jest.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ back }),
  useSearchParams: () => new URLSearchParams()
}));

beforeEach(() => {
  back.mockClear();
  resetNavigationHistory();
});

describe('link "Voltar" (DT-122)', () => {
  it('mostra o destino da página atual como link de verdade', () => {
    pathname = '/admin/atletas/1';
    render(<AutoBackLink />);

    expect(screen.getByRole('link', { name: 'Voltar aos atletas' })).toHaveAttribute(
      'href',
      '/admin/atletas'
    );
  });

  it('não aparece na página inicial de cada área', () => {
    pathname = '/admin';
    const { container, rerender } = render(<AutoBackLink />);

    expect(container).toBeEmptyDOMElement();

    pathname = '/';
    rerender(<AutoBackLink />);

    expect(container).toBeEmptyDOMElement();
  });

  it('usa o histórico quando a página anterior é o destino (mantém filtros e rolagem)', () => {
    window.history.pushState({}, '', '/admin/atletas/1');
    recordNavigation('/admin/atletas?status=ACTIVE');
    recordNavigation('/admin/atletas/1');
    render(<BackLink href="/admin/atletas" label="Voltar aos atletas" />);

    fireEvent.click(screen.getByRole('link', { name: 'Voltar aos atletas' }));

    expect(back).toHaveBeenCalledTimes(1);
  });

  it('navega pelo link quando a página veio de outro lugar ou por link direto', () => {
    recordNavigation('/admin');
    recordNavigation('/admin/atletas/1');
    const { rerender } = render(<BackLink href="/admin/atletas" label="Voltar aos atletas" />);

    fireEvent.click(screen.getByRole('link', { name: 'Voltar aos atletas' }));

    resetNavigationHistory();
    rerender(<BackLink href="/admin/atletas" label="Voltar aos atletas" />);
    fireEvent.click(screen.getByRole('link', { name: 'Voltar aos atletas' }));

    expect(back).not.toHaveBeenCalled();
  });

  it('Ctrl/Cmd + clique abre em nova aba, sem mexer no histórico desta', () => {
    recordNavigation('/admin/atletas');
    recordNavigation('/admin/atletas/1');
    render(<BackLink href="/admin/atletas" label="Voltar aos atletas" />);

    fireEvent.click(screen.getByRole('link', { name: 'Voltar aos atletas' }), { ctrlKey: true });
    fireEvent.click(screen.getByRole('link', { name: 'Voltar aos atletas' }), { metaKey: true });

    expect(back).not.toHaveBeenCalled();
  });
});
