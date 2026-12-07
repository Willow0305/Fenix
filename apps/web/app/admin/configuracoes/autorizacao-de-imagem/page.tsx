'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  Alert,
  ErrorSummary,
  Loading,
  PageHeader,
  TextArea,
  useSubmit
} from '../../../../components/ui';
import { api } from '../../../../lib/api-client';
import { useAuth } from '../../../../lib/auth-context';
import { formatDateTime } from '../../../../lib/format';
import type { ImageTerm } from '../../../../lib/image-consent-types';
import { LEGAL_TEXT_FORMAT_HINT } from '../../../../lib/legal-text';
import { useResource } from '../../../../lib/use-resource';

/**
 * Texto do termo de autorização de uso de imagem (DT-119). Cada alteração vira uma versão
 * nova; autorizações já assinadas continuam ligadas à versão que a pessoa assinou.
 */
export default function ImageTermSettingsPage() {
  const { can } = useAuth();
  const term = useResource<ImageTerm>('/public/image-authorization-term');
  const [content, setContent] = useState('');
  const editable = can('settings.public.manage');

  useEffect(() => {
    if (term.data) {
      setContent(term.data.content);
    }
  }, [term.data]);

  const publish = useSubmit(async () => {
    const published = await api<ImageTerm>('/image-authorization-term', {
      method: 'PUT',
      body: { content }
    });

    publish.setMessage(
      published.id === term.data?.id
        ? 'O texto não mudou: continua a mesma versão.'
        : `Versão ${published.version} publicada.`
    );
    term.setData(published);
  });

  return (
    <>
      <PageHeader
        title="Termo de uso de imagem"
        description="Texto que atletas e responsáveis assinam para autorizar fotos, vídeos e transmissões."
        actions={
          <Link href="/admin/configuracoes" className="btn btn-secondary">
            Voltar às configurações
          </Link>
        }
      />
      <Alert kind="warning">
        Este texto foi escrito pelo sistema como modelo e precisa da revisão de um advogado antes de
        ser usado com atletas de verdade.
      </Alert>
      {!term.data ? (
        term.error ? (
          <Alert kind="error">{term.error}</Alert>
        ) : (
          <Loading />
        )
      ) : (
        <form className="card stack" onSubmit={(event) => void publish.submit(event)}>
          <p className="muted m-0">
            Em vigor: versão {term.data.version}, desde {formatDateTime(term.data.publishedAt)}.{' '}
            <Link href="/autorizacao-de-imagem" target="_blank">
              Ver no site
            </Link>
          </p>
          {publish.message ? <Alert kind="success">{publish.message}</Alert> : null}
          <ErrorSummary error={publish.error} />
          <TextArea
            label="Texto do termo"
            rows={24}
            maxLength={30000}
            required
            readOnly={!editable}
            hint={`${LEGAL_TEXT_FORMAT_HINT} Ao publicar uma alteração, ela vira a versão ${term.data.version + 1}. Os usos que a pessoa marca (site e redes, transmissões, nome junto da imagem) e as assinaturas são impressos pelo sistema, fora deste texto.`}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            error={publish.fieldError('content')}
          />
          {editable ? (
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={publish.pending}>
                {publish.pending ? 'Publicando…' : 'Publicar nova versão'}
              </button>
            </div>
          ) : (
            <Alert kind="info">Somente administradores alteram o texto do termo.</Alert>
          )}
        </form>
      )}
    </>
  );
}
