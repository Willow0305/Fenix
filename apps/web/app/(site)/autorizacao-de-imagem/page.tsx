import type { Metadata } from 'next';
import Link from 'next/link';

import { Icon } from '../../../components/icon';
import { LegalText } from '../../../components/legal-text';
import { LegalVersionNote } from '../../../components/legal-version';
import { IMAGE_USE_LABELS, IMAGE_USES, type ImageTerm } from '../../../lib/image-consent-types';
import { serverGet } from '../../../lib/server-api';

export const metadata: Metadata = {
  title: 'Autorização de uso de imagem',
  description:
    'Termo para autorizar o uso de fotos, vídeos e transmissões de jogos com atletas do Fênix Vôlei.'
};

/** Termo de autorização de uso de imagem e voz (DT-119), para ler antes de assinar. */
export default async function ImageAuthorizationPage() {
  const term = await serverGet<ImageTerm>('/public/image-authorization-term', 300);

  return (
    <div className="container stack pt-xl">
      <h1>Autorização de uso de imagem e voz</h1>
      <p className="m-0">
        Fotos, vídeos e transmissões dos jogos só mostram atletas que autorizaram. A autorização é
        gratuita, vale só para os usos que você marcar e pode ser retirada quando quiser. Não
        autorizar não impede ninguém de treinar ou jogar.
      </p>

      <section className="card stack" aria-labelledby="como">
        <h2 id="como" className="m-0">
          Como autorizar
        </h2>
        <ul className="stack gap-sm m-0">
          <li>
            <strong>Atleta menor de 18 anos:</strong> o pai, a mãe ou o responsável legal imprime o
            termo, marca os usos, assina e entrega à diretoria.
          </li>
          <li>
            <strong>Atleta maior de idade com conta no site:</strong> autorize ou retire a qualquer
            momento em <Link href="/minha-conta/atleta">Minha conta → Atleta</Link>. Se preferir,
            também pode assinar o termo impresso.
          </li>
        </ul>
        <p className="m-0">
          <Link href="/imprimir/autorizacao-de-imagem" className="btn btn-secondary">
            <Icon name="printer" /> Imprimir o termo
          </Link>
        </p>
      </section>

      <section className="stack" aria-labelledby="termo">
        <h2 id="termo" className="m-0">
          Termo
        </h2>
        {term ? <LegalVersionNote version={term} /> : null}
        <div className="card">
          {term ? (
            <LegalText content={term.content} level={3} />
          ) : (
            <p className="m-0">O termo não pôde ser carregado agora. Tente de novo mais tarde.</p>
          )}
        </div>
      </section>

      <section className="card stack" aria-labelledby="usos">
        <h2 id="usos" className="m-0">
          Usos que podem ser marcados
        </h2>
        <ul className="m-0">
          {IMAGE_USES.map((use) => (
            <li key={use}>{IMAGE_USE_LABELS[use]}</li>
          ))}
        </ul>
        <p className="muted m-0">
          Veja também a <Link href="/privacidade">Política de Privacidade</Link>.
        </p>
      </section>
    </div>
  );
}
