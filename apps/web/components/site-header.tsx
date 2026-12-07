'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';

import { useAuth } from '../lib/auth-context';
import { useCart } from '../lib/cart-context';
import { useMenuDismiss } from '../lib/use-menu-dismiss';
import { BrandLogo } from './brand-logo';
import styles from './site-header.module.scss';
import { Avatar } from './avatar';
import { NotificationBell } from './notification-bell';
import { Icon } from './icon';

export interface NavItem {
  readonly href: string;
  readonly label: string;
}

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

export function SiteHeader({
  teamName,
  logoUrl,
  logoAlt,
  liveNow = false
}: {
  readonly teamName: string;
  readonly logoUrl?: string | undefined;
  readonly logoAlt?: string | undefined;
  /** Há transmissão no ar (DT-117): mostra "Ao vivo" no menu. */
  readonly liveNow?: boolean;
}) {
  const { status, profile, can } = useAuth();
  const { cart } = useCart();
  const itemCount = cart?.itemCount ?? 0;
  const cartLabel =
    itemCount > 0
      ? `Carrinho: ${itemCount} ${itemCount === 1 ? 'item' : 'itens'}`
      : 'Carrinho vazio';
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useMenuDismiss({ open, onClose: close, trigger: menuButton, panel: nav });
  const isAdmin = can('dashboard.read');

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link href="/" className={styles.brand} onClick={() => setOpen(false)}>
          <BrandLogo src={logoUrl} alt={logoAlt} size={44} />
          <span>{teamName}</span>
        </Link>

        <button
          ref={menuButton}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? 'x-lg' : 'list'} label="Menu" />
        </button>

        <nav
          ref={nav}
          id="main-nav"
          aria-label="Principal"
          className={`${styles.nav} ${open ? styles.open : ''}`}
        >
          <ul>
            {PUBLIC_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {liveNow ? (
              <li>
                <Link
                  href="/ao-vivo"
                  className={styles.live}
                  aria-current={pathname === '/ao-vivo' ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className={styles.liveDot} aria-hidden="true" />
                  Ao vivo
                </Link>
              </li>
            ) : null}
          </ul>
          <div className={styles.account}>
            {status === 'authenticated' && profile ? (
              <>
                {isAdmin ? (
                  <Link
                    href="/admin"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setOpen(false)}
                  >
                    <Icon name="speedometer2" /> Painel
                  </Link>
                ) : null}
                {/* Carrinho como o sino: só o ícone e a quantidade. */}
                <Link
                  href="/loja/carrinho"
                  className="btn btn-secondary btn-sm notification-bell"
                  aria-label={cartLabel}
                  title={cartLabel}
                  onClick={() => setOpen(false)}
                >
                  <Icon name={itemCount > 0 ? 'cart-fill' : 'cart3'} />
                  {itemCount > 0 ? (
                    <span className="notification-count" aria-hidden="true">
                      {itemCount > 99 ? '99+' : itemCount}
                    </span>
                  ) : null}
                </Link>
                <NotificationBell onNavigate={() => setOpen(false)} />
                <Link
                  href="/minha-conta"
                  className="btn btn-primary btn-sm"
                  onClick={() => setOpen(false)}
                >
                  {profile.avatarUrl ? (
                    <Avatar src={profile.avatarUrl} name={profile.name} size={22} authenticated />
                  ) : (
                    <Icon name="person-circle" />
                  )}{' '}
                  {profile.name.split(' ')[0]}
                </Link>
              </>
            ) : status === 'anonymous' ? (
              <>
                {/* Carrinho como o sino: só o ícone e a quantidade. */}
                <Link
                  href="/loja/carrinho"
                  className="btn btn-secondary btn-sm notification-bell"
                  aria-label={cartLabel}
                  title={cartLabel}
                  onClick={() => setOpen(false)}
                >
                  <Icon name={itemCount > 0 ? 'cart-fill' : 'cart3'} />
                  {itemCount > 0 ? (
                    <span className="notification-count" aria-hidden="true">
                      {itemCount > 99 ? '99+' : itemCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href="/entrar"
                  className="btn btn-primary btn-sm"
                  onClick={() => setOpen(false)}
                >
                  <Icon name="box-arrow-in-right" /> Entrar
                </Link>
              </>
            ) : null}
          </div>
        </nav>
      </div>
    </header>
  );
}
