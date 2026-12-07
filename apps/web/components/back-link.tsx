'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type MouseEvent, useEffect } from 'react';

import { backTargetFor } from '../lib/back-navigation';
import { previousPathname, recordNavigation } from '../lib/navigation-history';
import { Icon } from './icon';

/**
 * Link "Voltar" (DT-122). É um link de verdade (abre em nova aba com Ctrl/Cmd ou botão do
 * meio). No clique simples, se a página anterior desta aba é o próprio destino, usa o
 * histórico do navegador: a lista volta com os filtros e a rolagem de antes.
 */
export function BackLink({
  href,
  label,
  className
}: {
  readonly href: string;
  /** Texto completo, por exemplo "Voltar aos atletas". */
  readonly label: string;
  readonly className?: string;
}) {
  const router = useRouter();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const plainClick =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const target = href.split(/[?#]/)[0];

    if (plainClick && previousPathname() === target && window.history.length > 1) {
      event.preventDefault();
      router.back();
    }
  };

  return (
    <Link href={href} className={`back-link${className ? ` ${className}` : ''}`} onClick={onClick}>
      <Icon name="arrow-left" /> {label}
    </Link>
  );
}

/** Faixa do "Voltar" no topo da página: mesmo lugar e aparência em todo o sistema. */
export function BackNav({
  href,
  label,
  className
}: {
  readonly href: string;
  readonly label: string;
  readonly className?: string;
}) {
  return (
    <div className={`back-nav no-print${className ? ` ${className}` : ''}`}>
      <BackLink href={href} label={label} />
    </div>
  );
}

/**
 * Link "Voltar" da página atual, calculado pelo endereço. Fica no topo do conteúdo, no mesmo
 * lugar em todas as páginas; não aparece nas páginas iniciais nem nas que têm o próprio link.
 */
export function AutoBackLink({ className }: { readonly className?: string }) {
  const pathname = usePathname();
  const target = backTargetFor(pathname);

  if (target === null) {
    return null;
  }

  return <BackNav href={target.href} label={target.label} {...(className ? { className } : {})} />;
}

/** Guarda o endereço de cada página aberta nesta aba, para o `BackLink`. */
export function NavigationTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    recordNavigation(search ? `${pathname}?${search}` : pathname);
  }, [pathname, search]);

  return null;
}
