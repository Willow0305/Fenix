import { IMAGE_USE_LABELS, IMAGE_USES, NO_USES, usesSummary } from './image-consent-types';

describe('usos da autorização de imagem (DT-119)', () => {
  it('resume só os usos marcados', () => {
    expect(usesSummary(NO_USES)).toBe('nenhum uso');
    expect(usesSummary({ ...NO_USES, allowsLiveStreams: true })).toBe('transmissões e gravações');
    expect(
      usesSummary({ allowsSiteAndSocial: true, allowsLiveStreams: true, allowsNameWithImage: true })
    ).toBe('site e redes sociais, transmissões e gravações, nome junto da imagem');
  });

  it('tem texto para cada uso', () => {
    expect(IMAGE_USES.every((use) => IMAGE_USE_LABELS[use].length > 10)).toBe(true);
  });
});
