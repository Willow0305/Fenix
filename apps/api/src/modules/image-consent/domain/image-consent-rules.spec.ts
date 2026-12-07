import {
  DEFAULT_IMAGE_TERM,
  grantProblem,
  IMAGE_USE_LABELS,
  IMAGE_USES,
  type ImageUses
} from './image-consent-rules';

const all: ImageUses = {
  allowsSiteAndSocial: true,
  allowsLiveStreams: true,
  allowsNameWithImage: true
};
const none: ImageUses = {
  allowsSiteAndSocial: false,
  allowsLiveStreams: false,
  allowsNameWithImage: false
};

describe('autorização de uso de imagem (DT-119)', () => {
  it('exige ao menos um uso marcado', () => {
    expect(grantProblem({ age: 30, signer: 'ATHLETE', uses: none })).toBe('NO_USE');
    expect(
      grantProblem({ age: 30, signer: 'ATHLETE', uses: { ...none, allowsLiveStreams: true } })
    ).toBeNull();
  });

  it('menor de 18 ou sem data de nascimento só com o responsável', () => {
    expect(grantProblem({ age: 17, signer: 'ATHLETE', uses: all })).toBe('GUARDIAN_REQUIRED');
    expect(grantProblem({ age: null, signer: 'ATHLETE', uses: all })).toBe('GUARDIAN_REQUIRED');
    expect(grantProblem({ age: 11, signer: 'GUARDIAN', uses: all })).toBeNull();
  });

  it('maior de idade assina por si', () => {
    expect(grantProblem({ age: 18, signer: 'GUARDIAN', uses: all })).toBe('ADULT_SIGNS');
    expect(grantProblem({ age: 18, signer: 'ATHLETE', uses: all })).toBeNull();
  });

  it('texto-modelo cita a revogação, o YouTube e a base legal', () => {
    expect(DEFAULT_IMAGE_TERM).toContain('art. 8º, § 5º');
    expect(DEFAULT_IMAGE_TERM).toContain('YouTube');
    expect(DEFAULT_IMAGE_TERM).toContain('Lei 8.069/1990');
    expect(DEFAULT_IMAGE_TERM).toContain('Lei 13.709/2018');
    expect(IMAGE_USES.every((use) => IMAGE_USE_LABELS[use].length > 0)).toBe(true);
  });
});
