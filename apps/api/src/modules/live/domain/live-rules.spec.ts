import { canTransition } from '../../../common/domain/state-machine';
import { LIVE_TRANSITIONS, parseYoutubeVideoId, youtubeEmbedUrl } from './live-rules';

describe('transmissão ao vivo (DT-117)', () => {
  const id = 'dQw4w9WgXcQ';

  it.each([
    id,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?feature=share&v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/live/${id}?feature=shared`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `www.youtube.com/watch?v=${id}`,
    `  youtu.be/${id}  `
  ])('lê o código do vídeo em %s', (input) => {
    expect(parseYoutubeVideoId(input)).toBe(id);
  });

  it.each([
    '',
    'abc',
    `https://vimeo.com/${id}`,
    `https://youtube.com.golpe.com/watch?v=${id}`,
    `https://www.youtube.com/watch?v=${id}x`,
    'https://www.youtube.com/watch',
    'https://www.youtube.com/@fenixvolei',
    `javascript:alert(1)//youtu.be/${id}`,
    `ftp://youtu.be/${id}`
  ])('recusa %s', (input) => {
    expect(parseYoutubeVideoId(input)).toBeNull();
  });

  it('player sem cookies até o play', () => {
    expect(youtubeEmbedUrl(id)).toBe(`https://www.youtube-nocookie.com/embed/${id}`);
  });

  it('agendada → no ar → encerrada, sem voltar', () => {
    expect(canTransition(LIVE_TRANSITIONS, 'SCHEDULED', 'LIVE')).toBe(true);
    expect(canTransition(LIVE_TRANSITIONS, 'LIVE', 'ENDED')).toBe(true);
    expect(canTransition(LIVE_TRANSITIONS, 'SCHEDULED', 'ENDED')).toBe(false);
    expect(canTransition(LIVE_TRANSITIONS, 'ENDED', 'LIVE')).toBe(false);
    expect(canTransition(LIVE_TRANSITIONS, 'LIVE', 'SCHEDULED')).toBe(false);
  });
});
