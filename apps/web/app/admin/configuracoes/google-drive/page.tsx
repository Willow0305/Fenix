'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { Icon } from '../../../../components/icon';
import {
  Alert,
  ConfirmDialog,
  Empty,
  ErrorSummary,
  Loading,
  PageHeader,
  Pagination,
  SelectField,
  Skeleton,
  TextField,
  useSubmit
} from '../../../../components/ui';
import { api } from '../../../../lib/api-client';
import type { Page } from '../../../../lib/api-types';
import { useAuth } from '../../../../lib/auth-context';
import {
  type DriveDocumentKind,
  DRIVE_KIND_LABELS,
  type DriveStatus,
  type DriveUploadRow
} from '../../../../lib/drive-types';
import { formatDateTime } from '../../../../lib/format';
import { useResource } from '../../../../lib/use-resource';

function size(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/**
 * Volta da tela do Google: o endereço traz `code` e `state` (ou `error`, quando a pessoa
 * cancela). O código vai para a API uma vez só e some da barra de endereço.
 */
function useGoogleReturn(onDone: () => Promise<void>) {
  const params = useSearchParams();
  const router = useRouter();
  const sent = useRef(false);
  const code = params.get('code');
  const state = params.get('state');
  const denied = params.get('error');
  const connect = useSubmit(async () => {
    await api('/google-drive/connection', { method: 'POST', body: { code, state } });
    connect.setMessage('Conta Google conectada.');
    await onDone();
  });

  useEffect(() => {
    if (sent.current || (!code && !denied)) {
      return;
    }

    sent.current = true;

    if (code && state) {
      void connect.submit().finally(() => router.replace('/admin/configuracoes/google-drive'));
    } else {
      router.replace('/admin/configuracoes/google-drive');
    }
    // Só na chegada à página.
  }, []);

  return { connect, denied: denied !== null && !code };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function DrivePanel() {
  const { can } = useAuth();
  const params = useSearchParams();
  const person = params.get('pessoa');
  const subjectId = person && UUID.test(person) ? person : undefined;
  const status = useResource<DriveStatus>('/google-drive');
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState<DriveDocumentKind | ''>('');
  const [search, setSearch] = useState('');
  const listUploads = can('files.read.restricted');
  const uploads = useResource<Page<DriveUploadRow>>(listUploads ? '/google-drive/uploads' : null, {
    page,
    pageSize: 20,
    ...(kind ? { kind } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
    ...(subjectId ? { subjectId } : {})
  });
  const filtered = kind !== '' || search.trim() !== '' || subjectId !== undefined;
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState<DriveUploadRow | null>(null);
  const [manual, setManual] = useState(false);
  const [removedNotice, setRemovedNotice] = useState<string | null>(null);
  const { connect, denied } = useGoogleReturn(async () => {
    await status.reload();
  });
  const start = useSubmit(async () => {
    const { url } = await api<{ url: string }>('/google-drive/authorization', { method: 'POST' });

    window.location.assign(url);
  });
  const manage = can('drive.connect');
  const connection = status.data?.connection ?? null;

  return (
    <>
      <PageHeader
        title="Google Drive"
        description="Guarde no Drive do clube os documentos que o sistema gera."
        actions={
          <Link href="/admin/configuracoes" className="btn btn-secondary">
            Voltar às configurações
          </Link>
        }
      />

      {denied ? (
        <Alert kind="warning">A conexão foi cancelada na tela do Google. Nada mudou.</Alert>
      ) : null}
      {connect.pending ? <Loading label="Conectando a conta Google…" /> : null}
      {connect.message ? <Alert kind="success">{connect.message}</Alert> : null}
      <ErrorSummary error={connect.error ?? start.error} />

      <section className="card stack" aria-labelledby="conta">
        <h2 id="conta" className="m-0">
          Conta do clube
        </h2>
        {status.error ? <Alert kind="error">{status.error}</Alert> : null}
        {!status.data ? <Skeleton lines={2} /> : null}
        {status.data?.mode === 'off' ? (
          <Alert kind="info">
            O Google Drive ainda não foi configurado neste servidor. Quem cuida da hospedagem
            precisa criar o acesso no Google Cloud do clube (veja o guia de implantação).
          </Alert>
        ) : null}
        {status.data?.mode === 'outbox' ? (
          <Alert kind="info">
            Modo de teste: a conexão é simulada e os arquivos ficam numa pasta do servidor. Nada vai
            para o Google.
          </Alert>
        ) : null}
        {status.data && status.data.mode !== 'off' ? (
          connection ? (
            <div className="stack gap-sm">
              <p className="m-0">
                <Icon name="google" /> Conectada a <strong>{connection.accountEmail}</strong> desde{' '}
                {formatDateTime(connection.connectedAt)}
                {connection.connectedBy ? ` por ${connection.connectedBy}` : ''}.
              </p>
              {connection.status === 'NEEDS_RECONNECT' ? (
                <Alert kind="warning">
                  O Google não aceita mais o acesso do sistema (senha trocada ou acesso removido na
                  conta). Conecte de novo para voltar a salvar.
                </Alert>
              ) : null}
              {manage ? (
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={start.pending}
                    onClick={() => void start.submit()}
                  >
                    {connection.status === 'NEEDS_RECONNECT'
                      ? 'Conectar de novo'
                      : 'Trocar de conta'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirming(true)}
                  >
                    Desconectar
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="stack gap-sm">
              <p className="m-0">Nenhuma conta Google conectada.</p>
              {manage ? (
                <p className="m-0">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={start.pending}
                    onClick={() => void start.submit()}
                  >
                    <Icon name="google" />{' '}
                    {start.pending ? 'Abrindo o Google…' : 'Conectar conta Google'}
                  </button>
                </p>
              ) : (
                <Alert kind="info">Peça a quem administra o sistema para conectar a conta.</Alert>
              )}
            </div>
          )
        ) : null}
      </section>

      <details className="card stack">
        <summary>
          <strong>O que o sistema pode fazer no Drive</strong>
        </summary>
        <ul className="stack gap-sm">
          <li>
            Só cria e vê as pastas e arquivos que ele mesmo envia. O resto do Drive do clube
            continua invisível para o sistema.
          </li>
          <li>
            Os arquivos ficam na pasta <strong>Fênix Vôlei - documentos do sistema</strong>,
            separados em Prestação de contas, Relatórios e Comprovantes do Caixa.
          </li>
          <li>
            Nada vai sozinho: cada arquivo é enviado quando alguém da diretoria toca em &quot;Salvar
            no Drive&quot;.
          </li>
          <li>
            Pastas: Prestação de contas, Relatórios, Comprovantes do Caixa, Comprovantes de
            pagamento (mensalidades e loja), Documentos de atletas (declaração do responsável e
            termo de imagem) e Documentos de parceiros.
          </li>
          <li>
            Relatórios, comprovantes e documentos de atletas têm dados pessoais, às vezes de
            crianças e adolescentes. Compartilhe essas pastas só com a diretoria. Apagar algo no
            sistema não apaga a cópia no Drive.
          </li>
          <li>
            Pedido de titular (LGPD, art. 18): abra a ficha do atleta e toque em &quot;Documentos
            deste atleta salvos no Google Drive&quot;, ou procure pelo nome do arquivo abaixo, e use
            &quot;Apagar do Drive&quot;. O motivo fica registrado.
          </li>
          <li>Desconectar não apaga os arquivos que já estão no Drive.</li>
        </ul>
      </details>

      {listUploads ? null : (
        <Alert kind="info">
          A lista de documentos salvos mostra termos assinados e comprovantes; só aparece para quem
          pode ver arquivos restritos.
        </Alert>
      )}

      <section className="card stack" aria-labelledby="enviados" hidden={!listUploads}>
        <h2 id="enviados" className="m-0">
          Documentos salvos
        </h2>
        {subjectId ? (
          <Alert kind="info">
            Mostrando só os documentos de uma pessoa.{' '}
            <Link href="/admin/configuracoes/google-drive">Mostrar todos</Link>
          </Alert>
        ) : null}
        {removedNotice ? <Alert kind="success">{removedNotice}</Alert> : null}
        <div className="row">
          <SelectField
            label="Tipo"
            value={kind}
            options={[
              { value: '', label: 'Todos' },
              ...(Object.keys(DRIVE_KIND_LABELS) as DriveDocumentKind[]).map((value) => ({
                value,
                label: DRIVE_KIND_LABELS[value]
              }))
            ]}
            onChange={(event) => {
              setKind(event.target.value as DriveDocumentKind | '');
              setPage(1);
            }}
          />
          <TextField
            label="Nome do arquivo"
            type="search"
            maxLength={120}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        {uploads.error ? <Alert kind="error">{uploads.error}</Alert> : null}
        {uploads.loading && !uploads.data ? <Loading /> : null}
        {uploads.data && uploads.data.data.length === 0 ? (
          filtered ? (
            <Empty>
              <p className="m-0">Nenhum documento com esses filtros.</p>
              <p className="m-0">
                <Link
                  href="/admin/configuracoes/google-drive"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setKind('');
                    setSearch('');
                    setPage(1);
                  }}
                >
                  Limpar filtros
                </Link>
              </p>
            </Empty>
          ) : (
            <Empty>Nenhum documento salvo no Drive ainda.</Empty>
          )
        ) : null}
        {uploads.data && uploads.data.data.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Arquivo</th>
                  <th scope="col">Tipo</th>
                  <th scope="col" className="num">
                    Tamanho
                  </th>
                  <th scope="col">Salvo por</th>
                  <th scope="col">Quando</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {uploads.data.data.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.webViewLink ? (
                        <a href={row.webViewLink} target="_blank" rel="noopener">
                          {row.fileName}
                        </a>
                      ) : (
                        row.fileName
                      )}
                      {row.currentAccount ? null : (
                        <div>
                          <small className="muted">Em uma conta Google anterior</small>
                        </div>
                      )}
                    </td>
                    <td>{DRIVE_KIND_LABELS[row.kind]}</td>
                    <td className="num">{size(row.sizeBytes)}</td>
                    <td>{row.uploadedBy ?? '—'}</td>
                    <td>{formatDateTime(row.createdAt)}</td>
                    <td>
                      {row.removal ? (
                        <small>
                          Apagado do Drive em {formatDateTime(row.removal.at)}
                          {row.removal.by ? ` por ${row.removal.by}` : ''}
                          {row.removal.method === 'MANUAL' ? ' (direto no Drive)' : ''}:{' '}
                          {row.removal.reason}
                        </small>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-link"
                          onClick={() => {
                            setManual(false);
                            setRemoving(row);
                          }}
                        >
                          Apagar do Drive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {uploads.data ? (
          <Pagination
            page={uploads.data.meta.page}
            pageSize={uploads.data.meta.pageSize}
            total={uploads.data.meta.total}
            noun={['documento', 'documentos']}
            onChange={setPage}
          />
        ) : null}
      </section>

      <ConfirmDialog
        open={removing !== null}
        title="Apagar a cópia do Drive"
        description={
          removing?.currentAccount
            ? `O arquivo "${removing.fileName}" é apagado de vez do Drive do clube (não vai para a lixeira). O registro de que foi salvo continua aqui, com o motivo.`
            : `O arquivo "${removing?.fileName ?? ''}" está numa conta Google que o sistema não acessa mais. Apague direto no Drive dessa conta e confirme aqui, com o motivo.`
        }
        confirmLabel="Apagar"
        danger
        requireReason
        onClose={() => setRemoving(null)}
        onConfirm={async (reason) => {
          const otherAccount = removing?.currentAccount === false;

          await api(`/google-drive/uploads/${removing?.id ?? ''}/removal`, {
            method: 'POST',
            body: { reason, manual: otherAccount || manual }
          });
          setRemovedNotice('Cópia apagada do Drive. O motivo ficou registrado.');
          await uploads.reload();
        }}
      >
        {removing?.currentAccount ? (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={manual}
              onChange={(event) => setManual(event.target.checked)}
            />
            <span>Já apaguei o arquivo direto no Drive (só registrar)</span>
          </label>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirming}
        title="Desconectar a conta Google"
        description="O sistema para de salvar no Drive e perde o acesso à conta. Os arquivos que já estão no Drive continuam lá."
        confirmLabel="Desconectar"
        danger
        onClose={() => setConfirming(false)}
        onConfirm={async () => {
          await api('/google-drive/connection', { method: 'DELETE' });
          await status.reload();
          await uploads.reload();
        }}
      />
    </>
  );
}

/** Google Drive do clube (DT-118): conectar, desconectar e ver o que foi salvo. */
export default function GoogleDrivePage() {
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <DrivePanel />
    </Suspense>
  );
}
