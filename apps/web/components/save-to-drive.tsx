'use client';

import { useState } from 'react';

import { api, errorMessage, type RequestOptions } from '../lib/api-client';
import { useAuth } from '../lib/auth-context';
import type { DriveSaveResult, DriveStatus } from '../lib/drive-types';
import { useResource } from '../lib/use-resource';
import { Icon } from './icon';
import { Alert } from './ui';

/**
 * Botão "Salvar no Drive" (DT-110): envia o documento gerado pelo sistema para a pasta do
 * clube no Google Drive. Só aparece para quem pode salvar e quando o servidor tem o Google
 * configurado; sem conta conectada, a mensagem da API diz o que fazer.
 */
export function SaveToDrive({
  path,
  query,
  label = 'Salvar no Drive',
  size = 'md',
  disabled = false
}: {
  /** Rota da API que salva o documento, ex.: `/accountability-reports/:id/drive`. */
  readonly path: string;
  readonly query?: RequestOptions['query'];
  readonly label?: string;
  readonly size?: 'sm' | 'md';
  readonly disabled?: boolean;
}) {
  const { can } = useAuth();
  const allowed = can('drive.save');
  const status = useResource<DriveStatus>(allowed ? '/google-drive' : null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<DriveSaveResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!allowed || status.data?.mode === 'off') {
    return null;
  }

  async function save() {
    setPending(true);
    setError(null);
    setResult(null);

    try {
      setResult(await api<DriveSaveResult>(path, { method: 'POST', query: query ?? {} }));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="stack gap-sm">
      <button
        type="button"
        className={`btn btn-secondary${size === 'sm' ? ' btn-sm' : ''}`}
        disabled={disabled || pending}
        onClick={() => void save()}
      >
        <Icon name="cloud-upload" /> {pending ? 'Salvando no Drive…' : label}
      </button>
      {result ? (
        <Alert kind="success">
          {result.alreadySaved ? 'Este arquivo já estava no Drive.' : 'Salvo no Drive.'}{' '}
          {result.webViewLink ? (
            <a href={result.webViewLink} target="_blank" rel="noopener">
              Abrir no Drive
            </a>
          ) : (
            <small>(simulação local: nada foi enviado ao Google)</small>
          )}
        </Alert>
      ) : null}
      {error ? <Alert kind="error">{error}</Alert> : null}
    </span>
  );
}
