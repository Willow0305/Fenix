'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { Icon } from '../../../components/icon';
import { Alert, Loading } from '../../../components/ui';
import type { PublicTeam } from '../../../lib/api-types';
import { useAuth } from '../../../lib/auth-context';
import { formatDate } from '../../../lib/format';
import { IMAGE_USE_LABELS, IMAGE_USES, type ImageTerm } from '../../../lib/image-consent-types';
import type { AthleteDetail } from '../../../lib/sports-types';
import { useResource } from '../../../lib/use-resource';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Termo de autorização de uso de imagem e voz (DT-111) para imprimir e assinar. Aberto pela
 * ficha do atleta (`?atleta=`), já traz o nome; aberto pelo site, sai em branco.
 */
function ImageAuthorizationForm() {
  const params = useSearchParams();
  const { can } = useAuth();
  const athleteId = params.get('atleta');
  const term = useResource<ImageTerm>('/public/image-authorization-term');
  const team = useResource<PublicTeam>('/public/team');
  const athlete = useResource<AthleteDetail>(
    athleteId && UUID.test(athleteId) && can('athletes.read') ? `/athletes/${athleteId}` : null
  );

  if (!term.data) {
    return term.error ? <Alert kind="error">{term.error}</Alert> : <Loading />;
  }

  const club = team.data?.officialName ?? 'Time Fênix Volleyball';
  const a = athlete.data;

  return (
    <div className="guardian-declaration stack">
      <div className="no-print stack">
        <p className="muted m-0">
          Imprima, marque SIM ou NÃO em cada uso e assine. Para atleta menor de 18 anos, quem assina
          é o pai, a mãe ou o responsável legal. Depois, a diretoria envia a foto ou o PDF do termo
          assinado na ficha do atleta.
        </p>
        <div>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Icon name="printer" /> Imprimir
          </button>
        </div>
      </div>

      <article className="stack">
        <h1 className="m-0">Termo de autorização de uso de imagem e voz</h1>
        <p className="m-0">
          {club} · versão {term.data.version} do termo
        </p>

        <section className="stack gap-xs" aria-label="Identificação">
          <p className="m-0">
            Atleta: {a ? <strong>{a.fullName}</strong> : <span className="blank long" />}
          </p>
          <p className="m-0">
            Data de nascimento:{' '}
            {a?.birthDate ? formatDate(a.birthDate) : <span className="blank short" />}
          </p>
          <p className="m-0">
            Quem assina: ( ) o próprio atleta, maior de 18 anos &nbsp; ( ) pai, mãe ou responsável
            legal
          </p>
          <p className="m-0">
            Nome de quem assina: <span className="blank long" />
          </p>
          <p className="m-0">
            CPF: <span className="blank" /> Relação com o atleta: <span className="blank short" />
          </p>
          <p className="m-0">
            Telefone: <span className="blank" />
          </p>
        </section>

        <div className="prose">{term.data.content}</div>

        <section className="stack gap-xs" aria-label="Usos autorizados">
          <h2 className="m-0">Usos autorizados</h2>
          <p className="m-0">Marque SIM ou NÃO em cada linha. Linha sem marcação vale como NÃO.</p>
          <ul className="m-0">
            {IMAGE_USES.map((use) => (
              <li key={use}>( ) SIM &nbsp; ( ) NÃO — {IMAGE_USE_LABELS[use]}</li>
            ))}
          </ul>
        </section>

        <div className="signature-lines">
          <p>
            Local e data: <span className="blank" />
          </p>
          <p>
            Assinatura de quem autoriza: <span className="blank long" />
          </p>
          <p>
            Ciência do atleta, se tiver 12 anos ou mais: <span className="blank long" />
          </p>
        </div>
        <p className="muted m-0">
          <small>
            Uso da diretoria: termo versão {term.data.version} ({term.data.id.slice(0, 8)}).
          </small>
        </p>
      </article>
    </div>
  );
}

export default function ImageAuthorizationPrintPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ImageAuthorizationForm />
    </Suspense>
  );
}
