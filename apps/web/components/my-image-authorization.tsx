'use client';

import Link from 'next/link';
import { useState } from 'react';

import { api } from '../lib/api-client';
import { formatDate } from '../lib/format';
import {
  IMAGE_USE_LABELS,
  IMAGE_USES,
  type ImageUses,
  type MyImageConsent,
  NO_USES,
  usesSummary
} from '../lib/image-consent-types';
import { useResource } from '../lib/use-resource';
import { LegalText } from './legal-text';
import { Alert, ConfirmDialog, ErrorSummary, Skeleton, useSubmit } from './ui';

/**
 * Uso de imagem na área do atleta (DT-111). Maior de idade autoriza, muda os usos ou retira
 * aqui; menor vê o que o responsável autorizou e também pode retirar.
 */
export function MyImageAuthorization() {
  const consent = useResource<MyImageConsent>('/me/image-authorization');
  const [editing, setEditing] = useState(false);
  const [uses, setUses] = useState<ImageUses>(NO_USES);
  const [revoking, setRevoking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const data = consent.data;

  const accept = useSubmit(async () => {
    if (!data) {
      return;
    }

    consent.setData(
      await api<MyImageConsent>('/me/image-authorization', {
        method: 'POST',
        body: { termVersionId: data.term.id, ...uses }
      })
    );
    setEditing(false);
    setNotice('Autorização registrada. Obrigado!');
  });

  if (!data) {
    return (
      <section className="card stack" aria-labelledby="uso-de-imagem">
        <h2 id="uso-de-imagem">Uso da sua imagem</h2>
        {consent.error ? (
          <Alert kind="error">
            Não foi possível carregar sua autorização de uso de imagem. Recarregue a página para
            tentar de novo.
          </Alert>
        ) : (
          <Skeleton lines={2} />
        )}
      </section>
    );
  }

  const current = data.current;
  const canChoose = !data.minor;

  return (
    <section className="card stack" aria-labelledby="uso-de-imagem">
      <h2 id="uso-de-imagem">Uso da sua imagem</h2>
      {notice ? <Alert kind="success">{notice}</Alert> : null}
      {current ? (
        <>
          <p className="m-0">
            Você autoriza: <strong>{usesSummary(current.uses)}</strong>.
          </p>
          <p className="muted m-0">
            {current.signer === 'GUARDIAN'
              ? `Autorizado por ${current.signerName}, seu responsável, em ${formatDate(current.signedOn)}.`
              : `Autorizado em ${formatDate(current.signedOn)}.`}{' '}
            Termo versão {current.termVersion}.
          </p>
        </>
      ) : (
        <p className="m-0">
          Você não autorizou o uso da sua imagem. O clube não mostra você em fotos, vídeos ou
          transmissões.
        </p>
      )}
      {data.minor && !current ? (
        <p className="muted m-0">
          Como você tem menos de 18 anos, quem autoriza é seu responsável: ele assina o termo e
          entrega à diretoria.
        </p>
      ) : null}

      {editing ? (
        <form className="stack" onSubmit={(event) => void accept.submit(event)}>
          <details>
            <summary>Ler o termo (versão {data.term.version})</summary>
            <LegalText content={data.term.content} level={3} />
          </details>
          <ErrorSummary error={accept.error} />
          <fieldset className="form-section">
            <legend>Marque só o que você autoriza</legend>
            {IMAGE_USES.map((use) => (
              <label key={use} className="checkbox">
                <input
                  type="checkbox"
                  checked={uses[use]}
                  onChange={(event) => setUses({ ...uses, [use]: event.target.checked })}
                />
                <span>{IMAGE_USE_LABELS[use]}</span>
              </label>
            ))}
          </fieldset>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={accept.pending}>
              {accept.pending ? 'Salvando…' : 'Li o termo e autorizo os usos marcados'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="row">
          {canChoose ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setUses(current ? current.uses : NO_USES);
                setEditing(true);
              }}
            >
              {current ? 'Mudar os usos' : 'Autorizar o uso da imagem'}
            </button>
          ) : null}
          {current ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRevoking(true)}
            >
              Retirar autorização
            </button>
          ) : null}
          <Link href="/autorizacao-de-imagem">Como funciona</Link>
        </div>
      )}

      <ConfirmDialog
        open={revoking}
        title="Retirar autorização de uso de imagem"
        description="O clube para de usar sua imagem em novas fotos, vídeos e transmissões. Se quiser que algo já publicado saia do ar, peça à diretoria: o clube retira em até 30 dias o que estiver nos canais dele."
        confirmLabel="Retirar"
        danger
        onClose={() => setRevoking(false)}
        onConfirm={async () => {
          consent.setData(
            await api<MyImageConsent>('/me/image-authorization/revocation', {
              method: 'POST',
              body: {}
            })
          );
          setNotice('Autorização retirada.');
        }}
      />
    </section>
  );
}
