import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { AutoBackLink } from '../../components/back-link';
import { SiteFooter } from '../../components/site-footer';
import { SiteHeader } from '../../components/site-header';
import { WhatsAppButton } from '../../components/whatsapp-button';
import type { LivePage } from '../../lib/live-types';
import { getPublicTeam, serverGet } from '../../lib/server-api';

/** Imagem ao compartilhar links do site: capa ou brasão enviados no painel (R-12). */
export async function generateMetadata(): Promise<Metadata> {
  const { brandAssets } = await getPublicTeam();
  const image = brandAssets.COVER ?? brandAssets.OFFICIAL;

  return image
    ? {
        openGraph: {
          type: 'website',
          locale: 'pt_BR',
          siteName: 'Fênix Vôlei',
          images: [{ url: image.url, alt: image.altText ?? 'Fênix Vôlei' }]
        }
      }
    : {};
}

export default async function SiteLayout({ children }: { readonly children: ReactNode }) {
  const [team, live] = await Promise.all([
    getPublicTeam(),
    serverGet<LivePage>('/public/live-streams', 30)
  ]);
  const logo = team.brandAssets.OFFICIAL;

  return (
    <>
      <SiteHeader
        teamName={team.teamName}
        logoUrl={logo?.url}
        logoAlt={logo?.altText ?? undefined}
        liveNow={Boolean(live?.live)}
      />
      <main id="conteudo">
        <AutoBackLink className="container" />
        {children}
      </main>
      <SiteFooter team={team} />
      <WhatsAppButton phone={team.phone} teamName={team.teamName} />
    </>
  );
}
