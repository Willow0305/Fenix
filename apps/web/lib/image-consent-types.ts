/** Autorização de uso de imagem e voz (DT-111). */
export type ImageUse = 'allowsSiteAndSocial' | 'allowsLiveStreams' | 'allowsNameWithImage';

export type ImageUses = Record<ImageUse, boolean>;

export type ImageSigner = 'ATHLETE' | 'GUARDIAN';

export const IMAGE_USES: readonly ImageUse[] = [
  'allowsSiteAndSocial',
  'allowsLiveStreams',
  'allowsNameWithImage'
];

/** Mesmo texto dos usos na API (`image-consent-rules.ts`). */
export const IMAGE_USE_LABELS: Record<ImageUse, string> = {
  allowsSiteAndSocial: 'Fotos e vídeos no site e nas redes sociais oficiais do clube',
  allowsLiveStreams: 'Transmissões ao vivo e gravações dos jogos no canal do clube no YouTube',
  allowsNameWithImage: 'Identificar o atleta pelo nome ou apelido esportivo junto da imagem'
};

export const NO_USES: ImageUses = {
  allowsSiteAndSocial: false,
  allowsLiveStreams: false,
  allowsNameWithImage: false
};

export interface ImageTerm {
  readonly id: string;
  readonly version: number;
  readonly content: string;
  readonly publishedAt: string;
}

export interface ImageAuthorization {
  readonly id: string;
  readonly signer: ImageSigner;
  readonly method: 'SIGNED_PAPER' | 'ONLINE';
  readonly signerName: string;
  readonly signedOn: string;
  readonly uses: ImageUses;
  readonly termVersion: number;
  readonly hasDocument: boolean;
  readonly recordedBy: string | null;
  readonly createdAt: string;
  readonly revokedAt: string | null;
  readonly revokeReason: string | null;
  readonly revokedBy: string | null;
}

export interface AthleteImageConsent {
  readonly athleteId: string;
  readonly minor: boolean;
  readonly current: ImageAuthorization | null;
  readonly history: readonly ImageAuthorization[];
  readonly term: { readonly id: string; readonly version: number };
}

export interface MyImageConsent {
  readonly minor: boolean;
  readonly current: ImageAuthorization | null;
  readonly term: ImageTerm;
}

export interface MissingImageConsent {
  readonly total: number;
  readonly athletes: readonly { id: string; name: string; minor: boolean }[];
}

export const SIGNER_LABELS: Record<ImageSigner, string> = {
  ATHLETE: 'o próprio atleta',
  GUARDIAN: 'responsável legal'
};

/** Usos marcados, em texto curto. */
export function usesSummary(uses: ImageUses): string {
  const short: Record<ImageUse, string> = {
    allowsSiteAndSocial: 'site e redes sociais',
    allowsLiveStreams: 'transmissões e gravações',
    allowsNameWithImage: 'nome junto da imagem'
  };
  const list = IMAGE_USES.filter((use) => uses[use]).map((use) => short[use]);

  return list.length === 0 ? 'nenhum uso' : list.join(', ');
}
