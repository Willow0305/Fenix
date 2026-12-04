'use client';

import Link from 'next/link';
import { useState } from 'react';

import { api } from '../lib/api-client';
import { useAuth } from '../lib/auth-context';
import { openProtectedFile } from '../lib/download';
import { formatDate, formatDateTime, todayCivil } from '../lib/format';
import {
  type AthleteImageConsent,
  IMAGE_USE_LABELS,
  IMAGE_USES,
  type ImageSigner,
  type ImageUses,
  NO_USES,
  SIGNER_LABELS,
  usesSummary
} from '../lib/image-consent-types';
import { useResource } from '../lib/use-resource';
import { Icon } from './icon';
import { SaveToDrive } from './save-to-drive';
import {
  Alert,
  ConfirmDialog,
  ErrorSummary,
  SelectField,
  Skeleton,
  TextField,
  useSubmit
} from './ui';

/**
 * Autorização de uso de imagem e voz na ficha do atleta (DT-111): o que está autorizado,
 * o termo assinado e o histórico. A diretoria imprime o termo, registra a via assinada
 * e registra a retirada quando o atleta ou o responsável pede.
 */
export function ImageAuthorizationCard({
  athleteId,
  athleteName,
  onChanged
}: {
  readonly athleteId: string;
  readonly athleteName: string;
  readonly onChanged?: () => void;
}) {
  const { can } = useAuth();
  const consent = useResource<AthleteImageConsent>(`/athletes/${athleteId}/image-authorizations`);
  const [registering, setRegistering] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [signerName, setSignerName] = useState('');
  // Atleta maior: o termo pode ter sido assinado pelo responsável antes dos 18 anos.
  const [signer, setSigner] = useState<ImageSigner>('ATHLETE');
  const [signedOn, setSignedOn] = useState(todayCivil());
  const [uses, setUses] = useState<ImageUses>(NO_USES);
  const [file, setFile] = useState<File | null>(null);
  const canEdit = can('athletes.update') && can('files.upload');
  const data = consent.data;

  const register = useSubmit(async () => {
    if (!data) {
      return;
    }

    const body = new FormData();

    body.set('termVersionId', data.term.id);
    body.set('signer', data.minor ? 'GUARDIAN' : signer);
    body.set('signerName', signerName.trim());
    body.set('signedOn', signedOn);

    for (const use of IMAGE_USES) {
      body.set(use, String(uses[use]));
    }

    if (file) {
      body.set('file', file);
    }

    consent.setData(
      await api<AthleteImageConsent>(`/athletes/${athleteId}/image-authorizations`, {
        method: 'POST',
        body
      })
    );
    setRegistering(false);
    setUses(NO_USES);
    setFile(null);
    setSignerName('');
    setNotice('Autorização registrada.');
    onChanged?.();
  });

  if (!data) {
    return (
      <section className="card stack" aria-labelledby="imagem">
        <h2 id="imagem">Uso de imagem</h2>
        {consent.error ? <Alert kind="error">{consent.error}</Alert> : <Skeleton lines={2} />}
      </section>
    );
  }

  const current = data.current;
  const outdated = current !== null && current.termVersion < data.term.version;

  return (
    <section className="card stack" aria-labelledby="imagem">
      <h2 id="imagem">Uso de imagem</h2>
      {notice ? <Alert kind="success">{notice}</Alert> : null}
      {fileError ? <Alert kind="error">{fileError}</Alert> : null}
      {current ? (
        <div className="stack gap-xs">
          <p className="m-0">
            <Icon name="camera-video" /> Autoriza: <strong>{usesSummary(current.uses)}</strong>.
          </p>
          <p className="muted m-0">
            Assinado por {current.signerName} ({SIGNER_LABELS[current.signer]}) em{' '}
            {formatDate(current.signedOn)},{' '}
            {current.method === 'ONLINE' ? 'na conta do atleta' : 'no termo impresso'} · termo
            versão {current.termVersion}.
          </p>
          {outdated ? (
            <Alert kind="info">
              O termo mudou depois desta autorização (versão {data.term.version}). Ela continua
              valendo; para os usos novos, peça uma nova assinatura.
            </Alert>
          ) : null}
          <div className="row">
            {current.hasDocument && can('files.read.restricted') ? (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setFileError(null);
                    void openProtectedFile(
                      `/athletes/${athleteId}/image-authorizations/${current.id}/file`
                    ).catch((error: unknown) =>
                      setFileError(
                        error instanceof Error
                          ? error.message
                          : 'Não foi possível abrir o termo assinado. Tente de novo.'
                      )
                    );
                  }}
                >
                  <Icon name="file-earmark-text" /> Ver termo assinado
                </button>
                <SaveToDrive
                  path={`/athletes/${athleteId}/image-authorizations/${current.id}/drive`}
                  size="sm"
                />
              </>
            ) : null}
            {can('athletes.update') ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRevoking(true)}
              >
                Retirar autorização
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <Alert kind="warning">
          Sem autorização de uso de imagem. Não mostre este atleta em fotos, vídeos ou transmissões
          {data.minor ? ' até o responsável assinar o termo.' : ' até ele autorizar.'}
        </Alert>
      )}

      {canEdit ? (
        <div className="row">
          <Link
            href={`/imprimir/autorizacao-de-imagem?atleta=${athleteId}`}
            target="_blank"
            className="btn btn-secondary btn-sm"
          >
            <Icon name="printer" /> Imprimir o termo (versão {data.term.version})
          </Link>
          {registering ? null : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSigner('ATHLETE');
                setSignerName(data.minor ? '' : athleteName);
                setRegistering(true);
              }}
            >
              Registrar termo assinado
            </button>
          )}
        </div>
      ) : null}

      {registering ? (
        <form className="stack" onSubmit={(event) => void register.submit(event)}>
          <p className="m-0">
            {data.minor
              ? 'Atleta menor de 18 anos (ou sem data de nascimento): quem assina é o pai, a mãe ou o responsável legal.'
              : 'Atleta maior de idade: ele mesmo assina. Termo do responsável assinado antes dos 18 anos também vale.'}{' '}
            Confira se o termo assinado é a versão {data.term.version}.
          </p>
          <ErrorSummary error={register.error} />
          <div className="form-grid">
            {data.minor ? null : (
              <SelectField
                label="Quem assinou"
                value={signer}
                options={[
                  { value: 'ATHLETE', label: 'O próprio atleta' },
                  { value: 'GUARDIAN', label: 'O responsável, antes de o atleta fazer 18 anos' }
                ]}
                onChange={(event) => {
                  const next = event.target.value as ImageSigner;

                  setSigner(next);
                  setSignerName(next === 'ATHLETE' ? athleteName : '');
                }}
                error={register.fieldError('signer')}
              />
            )}
            <TextField
              label={
                data.minor || signer === 'GUARDIAN'
                  ? 'Nome do responsável que assinou'
                  : 'Nome de quem assinou'
              }
              required
              maxLength={160}
              value={signerName}
              onChange={(event) => setSignerName(event.target.value)}
              error={register.fieldError('signerName')}
            />
            <TextField
              label="Data da assinatura"
              type="date"
              required
              max={todayCivil()}
              value={signedOn}
              onChange={(event) => setSignedOn(event.target.value)}
              error={register.fieldError('signedOn')}
            />
          </div>
          <fieldset className="form-section">
            <legend>Usos marcados com SIM no termo</legend>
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
            {register.fieldError('uses') ? (
              <p className="field-error m-0">{register.fieldError('uses')}</p>
            ) : null}
          </fieldset>
          <div className="field">
            <label htmlFor="termo-imagem-assinado">Termo assinado (foto ou PDF, até 10 MB)</label>
            <input
              id="termo-imagem-assinado"
              type="file"
              required
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={register.pending}>
              {register.pending ? 'Registrando…' : 'Registrar autorização'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRegistering(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}

      {data.history.length > 0 ? (
        <details>
          <summary>Histórico de autorizações ({data.history.length})</summary>
          <ul>
            {data.history.map((row) => (
              <li key={row.id}>
                {formatDate(row.signedOn)}: {usesSummary(row.uses)}, por {row.signerName} (termo
                versão {row.termVersion})
                {row.revokedAt
                  ? ` · encerrada em ${formatDateTime(row.revokedAt)}${row.revokedBy ? ` por ${row.revokedBy}` : ''}: ${row.revokeReason ?? ''}`
                  : ' · em vigor'}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <ConfirmDialog
        open={revoking}
        title="Retirar autorização de uso de imagem"
        description="A partir de agora o atleta não aparece em novas fotos, vídeos ou transmissões. Se pedirem, retire ou deixe como não listados, em até 30 dias, os conteúdos em que ele aparece."
        confirmLabel="Retirar"
        danger
        requireReason
        onClose={() => setRevoking(false)}
        onConfirm={async (reason) => {
          consent.setData(
            await api<AthleteImageConsent>(
              `/athletes/${athleteId}/image-authorizations/revocation`,
              { method: 'POST', body: { reason } }
            )
          );
          setNotice('Autorização retirada.');
          onChanged?.();
        }}
      />
    </section>
  );
}
