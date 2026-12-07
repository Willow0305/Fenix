/** Transmissão ao vivo de jogos pelo YouTube (DT-117). */
export type LiveStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';

export const LIVE_STATUS_LABELS: Record<LiveStatus, string> = {
  SCHEDULED: 'Agendada',
  LIVE: 'No ar',
  ENDED: 'Encerrada'
};

export interface LiveEventRef {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
}

export interface LiveStream {
  readonly id: string;
  readonly title: string;
  readonly youtubeVideoId: string;
  readonly status: LiveStatus;
  readonly scheduledFor: string | null;
  readonly startedAt: string | null;
  readonly endedAt: string | null;
  readonly event: LiveEventRef | null;
}

export interface LiveStreamAdmin extends LiveStream {
  readonly createdAt: string;
  readonly createdBy: string | null;
  readonly eventIsPublic: boolean;
}

export interface LivePage {
  readonly live: LiveStream | null;
  readonly upcoming: readonly LiveStream[];
  readonly replays: readonly LiveStream[];
}

/** Player sem cookies de rastreamento até a pessoa dar o play. */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

/** Miniatura pública do vídeo (servida pelo YouTube; liberada na CSP). */
export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}
