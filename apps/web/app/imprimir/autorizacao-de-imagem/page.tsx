'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { BackLink } from '../../../components/back-link';
import { BrandLogo } from '../../../components/brand-logo';
import { Icon } from '../../../components/icon';
import { LegalText } from '../../../components/legal-text';
import { Alert, Loading } from '../../../components/ui';
import type { PublicTeam } from '../../../lib/api-types';
import { useAuth } from '../../../lib/auth-context';
import { formatDate } from '../../../lib/format';
import { IMAGE_USE_LABELS, IMAGE_USES, type ImageTerm } from '../../../lib/image-consent-types';
import type { AthleteDetail } from '../../../lib/sports-types';
import { useResource } from '../../../lib/use-resource';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Campo do formulário: rótulo pequeno em cima e a resposta (ou a linha para escrever). */
function Field({
  label,
  value,
  wide = false
}: {
  readonly label: string;
  readonly value?: string | null | undefined;
  readonly wide?: boolean;
}) {
  return (
    <div className={wide ? 'form-sheet-field wide' : 'form-sheet-field'}>
      <span className="form-sheet-label">{label}</span>
      <span className="form-sheet-value">{value ?? ''}</span>
    </div>
  );
}

/** Quadrado para marcar a caneta. */
function Box({ label }: { readonly label: string }) {
  return (
    <span className="form-sheet-option">
      <span className="form-sheet-box" aria-hidden="true" />
      {label}
    </span>
  );
}

function clubAddress(team: PublicTeam | null): string | null {
  if (!team) {
    return null;
  }

  const { line1, line2, city, state } = team.address;
  const place = [city, state].filter(Boolean).join('/');
  const text = [line1, line2, place].filter(Boolean).join(', ');

  return text === '' ? null : text;
}

/**
 * Termo de autorização de uso de imagem e voz (DT-119) para imprimir e assinar, em folha A4
 * (DT-121). Aberto pela ficha do atleta (`?atleta=`), já traz o nome; aberto pelo site, sai em
 * branco.
 */
function ImageAuthorizationForm() {
  const params = useSearchParams();
  const { can } = useAuth();
  const athleteId = params.get('atleta');
  // Aberto pela ficha: volta para ela; aberto pelo site, para o termo no site.
  const fromRecord = athleteId !== null && UUID.test(athleteId) && can('athletes.read');
  const term = useResource<ImageTerm>('/public/image-authorization-term');
  const team = useResource<PublicTeam>('/public/team');
  const athlete = useResource<AthleteDetail>(fromRecord ? `/athletes/${athleteId}` : null);

  if (!term.data) {
    return term.error ? <Alert kind="error">{term.error}</Alert> : <Loading />;
  }

  const club = team.data?.officialName ?? 'Time Fênix Volleyball';
  const address = clubAddress(team.data);
  const a = athlete.data;
  const code = term.data.id.slice(0, 8).toUpperCase();

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <div className="stack gap-xs">
          <div>
            {fromRecord ? (
              <BackLink href={`/admin/atletas/${athleteId}`} label="Voltar à ficha do atleta" />
            ) : (
              <BackLink href="/autorizacao-de-imagem" label="Voltar ao termo de uso de imagem" />
            )}
          </div>
          <strong>Como usar</strong>
          <p className="muted m-0">
            Imprima, marque SIM ou NÃO em cada uso e assine. Para atleta menor de 18 anos, quem
            assina é o pai, a mãe ou o responsável legal. Depois, a diretoria envia a foto ou o PDF
            do termo assinado na ficha do atleta.
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Icon name="printer" /> Imprimir
          </button>
        </div>
      </div>

      <article className="form-sheet" aria-labelledby="titulo-termo">
        <header className="form-sheet-header">
          <BrandLogo src={team.data?.brandAssets.OFFICIAL?.url} alt="" size={56} />
          <div className="form-sheet-club">
            <strong>{club}</strong>
            {address ? <span>{address}</span> : null}
            {team.data?.email ? <span>{team.data.email}</span> : null}
          </div>
          <div className="form-sheet-version">
            <span>Termo versão {term.data.version}</span>
            <span>Código {code}</span>
          </div>
        </header>

        <h1 id="titulo-termo" className="form-sheet-title">
          Termo de autorização de uso de imagem e voz
        </h1>
        <p className="form-sheet-lead">
          Gratuita, só para os usos marcados com SIM e pode ser retirada a qualquer momento. Não
          autorizar não impede o atleta de treinar ou jogar.
        </p>

        <section className="form-sheet-section" aria-labelledby="sec-atleta">
          <h2 id="sec-atleta">1. Atleta</h2>
          <div className="form-sheet-grid">
            <Field label="Nome completo" value={a?.fullName} wide />
            <Field
              label="Data de nascimento"
              value={a?.birthDate ? formatDate(a.birthDate) : null}
            />
          </div>
        </section>

        <section className="form-sheet-section" aria-labelledby="sec-quem">
          <h2 id="sec-quem">2. Quem assina</h2>
          <div className="form-sheet-options">
            <Box label="O próprio atleta, maior de 18 anos" />
            <Box label="Pai, mãe ou responsável legal" />
          </div>
          <div className="form-sheet-grid">
            <Field label="Nome completo de quem assina" wide />
            <Field label="CPF" />
            <Field label="Relação com o atleta" />
            <Field label="Telefone" />
          </div>
        </section>

        <section className="form-sheet-section form-sheet-term" aria-labelledby="sec-termo">
          <h2 id="sec-termo">3. Termo</h2>
          <LegalText content={term.data.content} level={3} />
        </section>

        <section className="form-sheet-section form-sheet-keep" aria-labelledby="sec-usos">
          <h2 id="sec-usos">4. Usos autorizados</h2>
          <p className="form-sheet-hint">
            Marque SIM ou NÃO em cada linha. Linha sem marcação vale como NÃO.
          </p>
          <table className="form-sheet-uses">
            <thead>
              <tr>
                <th scope="col">Uso</th>
                <th scope="col">SIM</th>
                <th scope="col">NÃO</th>
              </tr>
            </thead>
            <tbody>
              {IMAGE_USES.map((use) => (
                <tr key={use}>
                  <th scope="row">{IMAGE_USE_LABELS[use]}</th>
                  <td>
                    <span className="form-sheet-box" />
                    <span className="visually-hidden">SIM</span>
                  </td>
                  <td>
                    <span className="form-sheet-box" />
                    <span className="visually-hidden">NÃO</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="form-sheet-section form-sheet-keep" aria-labelledby="sec-assinaturas">
          <h2 id="sec-assinaturas">5. Assinaturas</h2>
          <div className="form-sheet-grid">
            <Field label="Local" />
            <Field label="Data" />
          </div>
          <div className="form-sheet-signatures">
            <div className="form-sheet-signature">Assinatura de quem autoriza</div>
            <div className="form-sheet-signature">
              Assinatura do atleta de 16 ou 17 anos, junto com o responsável
            </div>
            <div className="form-sheet-signature">Ciência do atleta de 12 a 15 anos</div>
          </div>
        </section>

        <footer className="form-sheet-footer">
          <span>
            Uso da diretoria · termo versão {term.data.version} · código {code}
          </span>
          <span>Registrado no sistema em ____/____/______ por ______________________</span>
        </footer>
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
