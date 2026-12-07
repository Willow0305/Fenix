import type { Metadata } from 'next';
import Link from 'next/link';

import { LiveRefresh } from '../../../components/live-refresh';
import { formatDateTime } from '../../../lib/format';
import {
  type LivePage,
  type LiveStream,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
  youtubeWatchUrl
} from '../../../lib/live-types';
import { serverGet } from '../../../lib/server-api';

export const metadata: Metadata = {
  title: 'Ao vivo',
  description: 'Assista aos jogos do Fênix Vôlei ao vivo e reveja as transmissões anteriores.'
};

function Player({ stream }: { readonly stream: LiveStream }) {
  return (
    <div className="video-frame">
      {/* Player sem cookies até o play; nada do YouTube roda fora deste quadro (DT-117). */}
      <iframe
        src={youtubeEmbedUrl(stream.youtubeVideoId)}
        title={`Vídeo: ${stream.title}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
      />
    </div>
  );
}

function EventLink({ stream }: { readonly stream: LiveStream }) {
  return stream.event ? (
    <Link href={`/eventos/${stream.event.slug}`}>Ver o jogo na agenda</Link>
  ) : null;
}

/**
 * Ao vivo (DT-117): a transmissão no ar, as próximas e as gravações. O vídeo fica no YouTube
 * do clube; a página recarrega sozinha quando a diretoria coloca no ar ou encerra.
 */
export default async function LivePageView({
  searchParams
}: {
  readonly searchParams: Promise<{ assistir?: string }>;
}) {
  const { assistir } = await searchParams;
  const data = await serverGet<LivePage>('/public/live-streams', 15);
  const live = data?.live ?? null;
  const upcoming = data?.upcoming ?? [];
  const replays = data?.replays ?? [];
  const replay = live ? null : (replays.find((item) => item.id === assistir) ?? null);
  const playing = live ?? replay;

  return (
    <div className="container stack pt-xl">
      <LiveRefresh topics={['live']} />
      <header className="stack gap-sm">
        <h1 className="m-0">Ao vivo</h1>
        <p className="muted m-0">
          Os jogos do Fênix transmitidos pelo YouTube do clube. Horários de Rio Branco.
        </p>
      </header>

      {playing ? (
        <section className="stack" aria-labelledby="assistindo">
          <Player stream={playing} />
          <div className="stack gap-sm">
            <h2 id="assistindo" className="m-0 row">
              {live ? <span className="badge badge-danger">Ao vivo</span> : null}
              {playing.title}
            </h2>
            <p className="m-0 muted">
              {live
                ? `No ar desde ${formatDateTime(playing.startedAt)}.`
                : `Transmitido em ${formatDateTime(playing.startedAt)}.`}
            </p>
            <p className="m-0 row">
              <a href={youtubeWatchUrl(playing.youtubeVideoId)} target="_blank" rel="noopener">
                Abrir no YouTube (chat e tela cheia)
              </a>
              <EventLink stream={playing} />
            </p>
          </div>
        </section>
      ) : (
        <div className="card empty stack gap-sm">
          <p className="m-0">
            <strong>Nenhum jogo no ar agora.</strong>
          </p>
          <p className="m-0">
            Quando a transmissão começar, ela aparece aqui. Para ser avisado, ligue os avisos de
            &quot;Eventos e jogos&quot; em <Link href="/minha-conta">Minha conta</Link>.
          </p>
        </div>
      )}

      {upcoming.length > 0 ? (
        <section className="stack" aria-labelledby="proximas">
          <h2 id="proximas" className="list-title">
            Próximas transmissões
          </h2>
          <ul className="stack gap-sm list-plain">
            {upcoming.map((item) => (
              <li key={item.id} className="card row">
                <strong>{item.title}</strong>
                <span className="muted">
                  {item.scheduledFor ? formatDateTime(item.scheduledFor) : 'Horário a confirmar'}
                </span>
                <EventLink stream={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {replays.length > 0 ? (
        <section className="stack" aria-labelledby="anteriores">
          <h2 id="anteriores" className="list-title">
            Transmissões anteriores
          </h2>
          <div className="card-grid" style={{ '--card-min': '240px' } as React.CSSProperties}>
            {replays.map((item) => (
              <Link
                key={item.id}
                href={`/ao-vivo?assistir=${item.id}`}
                className="card replay-card"
                aria-current={replay?.id === item.id ? 'true' : undefined}
              >
                <img
                  src={youtubeThumbnailUrl(item.youtubeVideoId)}
                  alt=""
                  loading="lazy"
                  width={480}
                  height={360}
                />
                <strong>{item.title}</strong>
                <small className="muted">{formatDateTime(item.startedAt)}</small>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
