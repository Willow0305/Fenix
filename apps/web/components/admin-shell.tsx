'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useCallback, useRef, useState } from 'react';

import { useAuth } from '../lib/auth-context';
import { useMenuDismiss } from '../lib/use-menu-dismiss';
import { useResource } from '../lib/use-resource';
import styles from './admin-shell.module.scss';
import type { PublicTeam } from '../lib/api-types';
import { brandAsset } from '../lib/brand';
import { AutoBackLink } from './back-link';
import { BrandLogo } from './brand-logo';
import { Icon } from './icon';
import { GlobalSearch } from './global-search';
import { NotificationBell } from './notification-bell';

export interface AdminLink {
  readonly href: string;
  readonly label: string;
  readonly permission: string;
  /** Nome do ícone do Bootstrap Icons (docs/29 §3.11). */
  readonly icon: string;
}

export interface AdminGroup {
  readonly label: string;
  readonly links: readonly AdminLink[];
}

/** Navegação agrupada (11-UX-UI.md). Só exibe o que o usuário pode acessar. */
export const ADMIN_NAV: readonly AdminGroup[] = [
  {
    label: 'Visão geral',
    links: [{ href: '/admin', icon: 'speedometer2', label: 'Painel', permission: 'dashboard.read' }]
  },
  {
    label: 'Pessoas',
    links: [
      {
        href: '/admin/atletas',
        icon: 'person-badge',
        label: 'Atletas',
        permission: 'athletes.read'
      },
      {
        href: '/admin/interessados',
        icon: 'person-raised-hand',
        label: 'Interessados',
        permission: 'registrations.read'
      },
      {
        href: '/admin/seletivas',
        icon: 'clipboard-check',
        label: 'Seletivas',
        permission: 'registrations.read'
      },
      {
        href: '/admin/equipes',
        icon: 'people',
        label: 'Equipes e categorias',
        permission: 'athletes.read'
      }
    ]
  },
  {
    label: 'Financeiro',
    links: [
      {
        href: '/admin/mensalidades',
        icon: 'calendar2-check',
        label: 'Mensalidades',
        permission: 'fees.read'
      },
      { href: '/admin/planos', icon: 'card-list', label: 'Planos', permission: 'fees.read' },
      { href: '/admin/caixa', icon: 'cash-coin', label: 'Caixa Fênix', permission: 'finance.read' },
      {
        href: '/admin/pix',
        icon: 'qr-code',
        label: 'PIX e cartão',
        permission: 'payments.confirm'
      },
      {
        href: '/admin/caixa/painel',
        icon: 'bar-chart-line',
        label: 'Painel financeiro',
        permission: 'finance.read'
      },
      {
        href: '/admin/caixa/obrigacoes',
        icon: 'arrow-left-right',
        label: 'Pagar e receber',
        permission: 'finance.read'
      },
      {
        href: '/admin/caixa/fechamentos',
        icon: 'journal-check',
        label: 'Fechamentos',
        permission: 'finance.read'
      },
      {
        href: '/admin/caixa/prestacao-de-contas',
        icon: 'file-earmark-text',
        label: 'Prestação de contas',
        permission: 'accountability.read'
      },
      {
        href: '/admin/caixa/cadastros',
        icon: 'bank',
        label: 'Contas e categorias',
        permission: 'finance.read'
      }
    ]
  },
  {
    label: 'Loja',
    links: [
      { href: '/admin/produtos', icon: 'bag', label: 'Produtos', permission: 'products.manage' },
      { href: '/admin/pedidos', icon: 'receipt', label: 'Pedidos', permission: 'orders.read' },
      {
        href: '/admin/entrega',
        icon: 'truck',
        label: 'Entrega em casa',
        permission: 'delivery.manage'
      },
      {
        href: '/admin/devolucoes',
        icon: 'arrow-counterclockwise',
        label: 'Trocas e devoluções',
        permission: 'orders.read'
      },
      {
        href: '/admin/remessas',
        icon: 'box-seam',
        label: 'Remessas',
        permission: 'campaigns.manage'
      },
      {
        href: '/admin/avaliacoes',
        icon: 'star',
        label: 'Avaliações',
        permission: 'reviews.moderate'
      },
      {
        href: '/admin/cupons',
        icon: 'ticket-perforated',
        label: 'Cupons',
        permission: 'coupons.manage'
      }
    ]
  },
  {
    label: 'Afiliação',
    links: [
      { href: '/admin/afiliacao', icon: 'grid', label: 'Visão geral', permission: 'cards.read' },
      {
        href: '/admin/afiliacao/planos',
        icon: 'tags',
        label: 'Planos de afiliação',
        permission: 'products.manage'
      },
      {
        href: '/admin/afiliacao/beneficios',
        icon: 'percent',
        label: 'Benefícios',
        permission: 'benefits.manage'
      },
      {
        href: '/admin/afiliacao/carteirinhas',
        icon: 'person-vcard',
        label: 'Carteirinhas',
        permission: 'cards.read'
      },
      {
        href: '/admin/afiliacao/visual',
        icon: 'palette',
        label: 'Visual da carteirinha',
        permission: 'cards.read'
      }
    ]
  },
  {
    label: 'Parceiros',
    links: [
      { href: '/admin/parceiros', icon: 'shop', label: 'Parceiros', permission: 'partners.manage' },
      {
        href: '/admin/servicos',
        icon: 'briefcase',
        label: 'Profissionais e serviços',
        permission: 'services.manage'
      },
      {
        href: '/admin/agendamentos',
        icon: 'calendar-event',
        label: 'Agendamentos',
        permission: 'appointments.manage'
      },
      {
        href: '/admin/repasses',
        icon: 'currency-exchange',
        label: 'Repasses',
        permission: 'settlements.manage'
      }
    ]
  },
  {
    label: 'Comunicação',
    links: [
      { href: '/admin/noticias', icon: 'newspaper', label: 'Notícias', permission: 'news.manage' },
      {
        href: '/admin/eventos',
        icon: 'calendar3',
        label: 'Eventos e partidas',
        permission: 'events.manage'
      },
      {
        href: '/admin/ao-vivo',
        icon: 'broadcast',
        label: 'Ao vivo',
        permission: 'live.manage'
      },
      {
        href: '/admin/forum',
        icon: 'chat-square-text',
        label: 'Fórum e moderação',
        permission: 'forum.moderate'
      },
      {
        href: '/admin/notificacoes',
        icon: 'megaphone',
        label: 'Notificações',
        permission: 'notifications.send'
      }
    ]
  },
  {
    label: 'Governança',
    links: [
      {
        href: '/admin/relatorios',
        icon: 'bar-chart',
        label: 'Relatórios',
        permission: 'reports.read'
      },
      { href: '/admin/usuarios', icon: 'person-gear', label: 'Usuários', permission: 'users.read' },
      {
        href: '/admin/papeis',
        icon: 'shield-lock',
        label: 'Papéis e permissões',
        permission: 'users.read'
      },
      {
        href: '/admin/configuracoes',
        icon: 'gear',
        label: 'Configurações',
        permission: 'dashboard.read'
      },
      {
        href: '/admin/auditoria',
        icon: 'clock-history',
        label: 'Auditoria',
        permission: 'audit.read'
      },
      {
        href: '/admin/privacidade',
        icon: 'incognito',
        label: 'Privacidade (LGPD)',
        permission: 'privacy.requests.manage'
      }
    ]
  }
];

export function AdminShell({ children }: { readonly children: ReactNode }) {
  const { profile, can, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const close = useCallback(() => setOpen(false), []);

  // Menu lateral no celular: foco entra nele, Esc fecha e o conteúdo atrás fica inativo.
  useMenuDismiss({ open, onClose: close, trigger: menuButton, panel: sidebar, focusInside: true });
  // Pendências por item do menu (DT-061); atualizam sozinhas pelo tempo real.
  const badges = useResource<Record<string, number>>(
    can('dashboard.read') ? '/dashboard/badges' : null
  );
  const pending = (href: string) => badges.data?.[href] ?? 0;
  const team = useResource<PublicTeam>('/public/team');
  const boardLogo = team.data ? brandAsset(team.data.brandAssets, 'BOARD') : undefined;
  const total = Object.values(badges.data ?? {}).reduce((sum, count) => sum + count, 0);

  return (
    <div className={styles.shell}>
      <aside
        ref={sidebar}
        className={`${styles.sidebar} ${open ? styles.open : ''}`}
        aria-label="Navegação administrativa"
      >
        <Link href="/" className={styles.brand}>
          <BrandLogo src={boardLogo?.url} alt={boardLogo?.altText ?? undefined} size={36} />
          <span>Fênix</span>
          <small>Painel</small>
        </Link>
        <nav>
          {ADMIN_NAV.map((group) => {
            const links = group.links.filter((link) => can(link.permission));

            if (links.length === 0) {
              return null;
            }

            return (
              <div key={group.label} className={styles.group}>
                <span className={styles.groupLabel}>{group.label}</span>
                <ul>
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={pathname === link.href ? 'page' : undefined}
                        onClick={() => setOpen(false)}
                      >
                        <Icon name={link.icon} /> {link.label}
                        {pending(link.href) > 0 ? (
                          <span
                            className="nav-badge"
                            aria-label={`${pending(link.href)} aguardando ação`}
                          >
                            {pending(link.href) > 99 ? '99+' : pending(link.href)}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>
      {open ? (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <div className={styles.main} inert={open}>
        <header className={styles.topbar}>
          <button
            ref={menuButton}
            type="button"
            className={`btn btn-secondary btn-sm ${styles.menu}`}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="list" /> <span className="label-sm-hidden">Menu</span>
            {total > 0 ? (
              <span className="nav-badge" aria-label={`${total} aguardando ação`}>
                {total > 99 ? '99+' : total}
              </span>
            ) : null}
          </button>
          <span className="spacer" />
          <GlobalSearch />
          <NotificationBell />
          <Link href="/minha-conta" className={styles.profile}>
            <Icon name="person-circle" /> <span className="label-sm-hidden">{profile?.name}</span>
          </Link>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void logout()}>
            <Icon name="box-arrow-right" /> <span className="label-sm-hidden">Sair</span>
          </button>
        </header>
        <main id="conteudo" className={styles.content}>
          <AutoBackLink />
          {children}
        </main>
      </div>
    </div>
  );
}
