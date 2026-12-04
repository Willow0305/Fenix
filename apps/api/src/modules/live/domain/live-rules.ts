import type { TransitionTable } from '../../../common/domain/state-machine';

/** Situações da transmissão (DT-109). */
export type LiveStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';

export const LIVE_STATUS_LABELS: Record<LiveStatus, string> = {
  SCHEDULED: 'Agendada',
  LIVE: 'No ar',
  ENDED: 'Encerrada'
};

/** Agendada → no ar → encerrada. Agendada que não vai acontecer é excluída, não encerrada. */
export const LIVE_TRANSITIONS: TransitionTable<LiveStatus> = {
  SCHEDULED: ['LIVE'],
  LIVE: ['ENDED']
};

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
]);
/** Caminhos com o código logo depois: /live/ID, /embed/ID, /shorts/ID, /v/ID. */
const PATH_WITH_ID = /^\/(?:live|embed|shorts|v)\/([^/?#]+)/;

/**
 * Código do vídeo a partir do que a diretoria colar: o link de "Compartilhar" do YouTube
 * (youtube.com/watch?v=…, youtu.be/…, youtube.com/live/…) ou o próprio código. Qualquer
 * outro site é recusado, para o player nunca carregar conteúdo de terceiros.
 */
export function parseYoutubeVideoId(input: string): string | null {
  const value = input.trim();

  if (VIDEO_ID.test(value)) {
    return value;
  }

  let url: URL;

  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  const host = url.hostname.toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.slice(1).split('/')[0] ?? null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    candidate =
      url.pathname === '/watch'
        ? url.searchParams.get('v')
        : (PATH_WITH_ID.exec(url.pathname)?.[1] ?? null);
  }

  return candidate !== null && VIDEO_ID.test(candidate) ? candidate : null;
}

/** Endereço do player sem cookies de rastreamento até a pessoa dar o play. */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

/** Link para assistir no próprio YouTube (chat, tela cheia no app). */
export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
