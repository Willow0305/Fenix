'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';

import {
  Alert,
  ConfirmDialog,
  Empty,
  ErrorSummary,
  Loading,
  PageHeader,
  Pagination,
  SelectField,
  TextField,
  useSubmit
} from '../../../components/ui';
import { api } from '../../../lib/api-client';
import type { Page } from '../../../lib/api-types';
import { useAuth } from '../../../lib/auth-context';
import type { TeamEvent } from '../../../lib/content-types';
import { formatDateTime, plural } from '../../../lib/format';
import type { MissingImageConsent } from '../../../lib/image-consent-types';
import {
  LIVE_STATUS_LABELS,
  type LiveStatus,
  type LiveStreamAdmin,
  youtubeWatchUrl
} from '../../../lib/live-types';
import { useResource } from '../../../lib/use-resource';

interface Form {
  title: string;
  video: string;
  eventId: string;
  scheduledFor: string;
}

const EMPTY: Form = { title: '', video: '', eventId: '', scheduledFor: '' };

const BADGE: Record<LiveStatus, string> = {
  LIVE: 'badge badge-danger',
  SCHEDULED: 'badge badge-info',
  ENDED: 'badge'
};

/** ISO (UTC) para o campo `datetime-local`, no horário do aparelho. */
function toLocalInput(iso: string | null): string {
  if (!iso) {
    return '';
  }

  const date = new Date(iso);

  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

type Pending = { stream: LiveStreamAdmin; action: 'start' | 'end' | 'delete' };

/** Ao vivo (DT-117): a diretoria cola o link da transmissão do YouTube e coloca no ar. */
export default function AdminLivePage() {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const list = useResource<Page<LiveStreamAdmin>>('/live-streams', { page, pageSize: 20 });
  const missing = useResource<MissingImageConsent>(
    can('athletes.read') ? '/image-authorizations/missing' : null,
    { use: 'allowsLiveStreams' }
  );
  const events = useResource<Page<TeamEvent>>(can('events.manage') ? '/events' : null, {
    pageSize: 100
  });
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const live = list.data?.data.find((item) => item.status === 'LIVE') ?? null;

  const save = useSubmit(async () => {
    const body = {
      title: form.title,
      video: form.video,
      ...(form.eventId ? { eventId: form.eventId } : {}),
      ...(form.scheduledFor ? { scheduledFor: new Date(form.scheduledFor).toISOString() } : {})
    };

    await api(editing ? `/live-streams/${editing}` : '/live-streams', {
      method: editing ? 'PUT' : 'POST',
      body
    });
    save.setMessage(editing ? 'Transmissão atualizada.' : 'Transmissão cadastrada.');
    setForm(EMPTY);
    setEditing(null);
    await list.reload();
  });

  function edit(stream: LiveStreamAdmin) {
    setEditing(stream.id);
    setForm({
      title: stream.title,
      video: youtubeWatchUrl(stream.youtubeVideoId),
      eventId: stream.event?.id ?? '',
      scheduledFor: toLocalInput(stream.scheduledFor)
    });
    // Sem animação para quem pediu menos movimento; o foco vai junto, para quem usa teclado.
    const form = document.getElementById('form-transmissao');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    form?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    form?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }

  const eventOptions = [
    { value: '', label: 'Nenhum' },
    ...(events.data?.data ?? []).map((event) => ({
      value: event.id,
      label: `${event.title} · ${formatDateTime(event.startsAt)}`
    }))
  ];

  return (
    <>
      <PageHeader
        title="Ao vivo"
        description="Transmita os jogos pelo YouTube do clube e mostre no site, em Ao vivo."
        actions={
          <Link href="/ao-vivo" className="btn btn-secondary" target="_blank">
            Ver no site
          </Link>
        }
      />

      {live ? (
        <Alert kind="info">
          <strong>No ar agora:</strong> {live.title}. O site mostra &quot;Ao vivo&quot; no menu até
          você encerrar.
        </Alert>
      ) : null}

      {missing.data && missing.data.total > 0 ? (
        <Alert kind="warning">
          <strong>
            {plural(missing.data.total, 'atleta ativo', 'atletas ativos')} sem autorização para
            transmissão.
          </strong>{' '}
          Não mostre quem não autorizou: enquadre a câmera de outro jeito ou não transmita. Para
          menores, quem autoriza é o responsável (termo em{' '}
          <Link href="/autorizacao-de-imagem" target="_blank">
            Autorização de uso de imagem
          </Link>
          ).
          <details>
            <summary>Ver atletas</summary>
            <ul>
              {missing.data.athletes.map((athlete) => (
                <li key={athlete.id}>
                  <Link href={`/admin/atletas/${athlete.id}`}>{athlete.name}</Link>
                  {athlete.minor ? ' (menor de idade)' : ''}
                </li>
              ))}
            </ul>
            {missing.data.total > missing.data.athletes.length ? (
              <p className="m-0">E mais {missing.data.total - missing.data.athletes.length}.</p>
            ) : null}
          </details>
        </Alert>
      ) : null}

      <details className="card stack">
        <summary>
          <strong>Como transmitir</strong>
        </summary>
        <ol className="stack gap-sm">
          <li>
            No celular, abra o app do YouTube com a conta do clube e toque em{' '}
            <strong>Criar → Transmitir ao vivo</strong> (o canal precisa estar liberado para
            transmissões; a primeira liberação pode levar até 24 horas).
          </li>
          <li>
            Toque em <strong>Compartilhar</strong> e copie o link.
          </li>
          <li>
            Cole o link abaixo e, quando o jogo começar, toque em <strong>Colocar no ar</strong>.
            Quem pediu avisos de &quot;Eventos e jogos&quot; recebe o aviso.
          </li>
          <li>
            Antes de transmitir, confira na ficha de cada atleta se há autorização de uso de imagem
            para transmissões (de menores, assinada pelo responsável).
          </li>
        </ol>
      </details>

      <form
        id="form-transmissao"
        className="card form"
        noValidate
        onSubmit={(event: FormEvent) => void save.submit(event)}
      >
        <h2 className="m-0">{editing ? 'Editar transmissão' : 'Nova transmissão'}</h2>
        <ErrorSummary error={save.error} />
        {save.message ? <Alert kind="success">{save.message}</Alert> : null}
        <div className="form-grid">
          <TextField
            label="Título"
            required
            maxLength={180}
            value={form.title}
            error={save.fieldError('title')}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <TextField
            label="Link da transmissão no YouTube"
            hint="O link de Compartilhar, ex.: https://youtube.com/live/…"
            required
            inputMode="url"
            value={form.video}
            error={save.fieldError('video')}
            onChange={(e) => setForm({ ...form, video: e.target.value })}
          />
          {events.data ? (
            <SelectField
              label="Jogo da agenda (opcional)"
              value={form.eventId}
              options={eventOptions}
              error={save.fieldError('eventId')}
              onChange={(e) => setForm({ ...form, eventId: e.target.value })}
            />
          ) : null}
          <TextField
            label="Começa em (opcional)"
            type="datetime-local"
            value={form.scheduledFor}
            hint="Aparece em Próximas transmissões no site."
            onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
          />
        </div>
        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={save.pending}>
            {save.pending ? 'Salvando…' : editing ? 'Salvar alterações' : 'Cadastrar'}
          </button>
          {editing ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditing(null);
                setForm(EMPTY);
              }}
            >
              Cancelar edição
            </button>
          ) : null}
        </div>
      </form>

      <section className="card stack" aria-labelledby="transmissoes">
        <h2 id="transmissoes" className="m-0">
          Transmissões
        </h2>
        {list.error ? <Alert kind="error">{list.error}</Alert> : null}
        {list.loading && !list.data ? <Loading /> : null}
        {list.data && list.data.data.length === 0 ? (
          <Empty>Nenhuma transmissão cadastrada.</Empty>
        ) : null}
        {list.data && list.data.data.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Transmissão</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Quando</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((stream) => (
                  <tr key={stream.id}>
                    <td>
                      <a
                        href={youtubeWatchUrl(stream.youtubeVideoId)}
                        target="_blank"
                        rel="noopener"
                      >
                        {stream.title}
                      </a>
                      {stream.event ? (
                        <div>
                          <small className="muted">
                            {stream.event.title}
                            {stream.eventIsPublic
                              ? ''
                              : ' (evento não público: não aparece no site)'}
                          </small>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className={BADGE[stream.status]}>
                        {LIVE_STATUS_LABELS[stream.status]}
                      </span>
                    </td>
                    <td>
                      {stream.status === 'SCHEDULED'
                        ? stream.scheduledFor
                          ? formatDateTime(stream.scheduledFor)
                          : 'Sem horário'
                        : formatDateTime(stream.startedAt)}
                    </td>
                    <td>
                      <div className="row">
                        {stream.status === 'SCHEDULED' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setPending({ stream, action: 'start' })}
                          >
                            Colocar no ar
                          </button>
                        ) : null}
                        {stream.status === 'LIVE' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setPending({ stream, action: 'end' })}
                          >
                            Encerrar
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => edit(stream)}
                        >
                          Editar
                        </button>
                        {stream.status !== 'LIVE' ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setPending({ stream, action: 'delete' })}
                          >
                            Excluir
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {list.data ? (
          <Pagination
            page={list.data.meta.page}
            pageSize={list.data.meta.pageSize}
            total={list.data.meta.total}
            noun={['transmissão', 'transmissões']}
            onChange={setPage}
          />
        ) : null}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.action === 'start'
            ? `Colocar no ar: ${pending.stream.title}`
            : pending?.action === 'end'
              ? `Encerrar: ${pending.stream.title}`
              : `Excluir: ${pending?.stream.title ?? ''}`
        }
        description={
          pending?.action === 'start'
            ? 'O site passa a mostrar o vídeo em Ao vivo e quem pediu avisos de jogos é avisado. Confira se a transmissão já começou no YouTube.'
            : pending?.action === 'end'
              ? 'A transmissão sai do ar no site e fica em Transmissões anteriores. Não dá para colocar no ar de novo.'
              : 'A transmissão sai do painel e do site. O vídeo continua no YouTube do clube.'
        }
        confirmLabel={
          pending?.action === 'start'
            ? 'Colocar no ar'
            : pending?.action === 'end'
              ? 'Encerrar'
              : 'Excluir'
        }
        danger={pending?.action !== 'start'}
        requireReason={pending?.action === 'delete'}
        onClose={() => setPending(null)}
        onConfirm={async (reason) => {
          const id = pending?.stream.id ?? '';

          if (pending?.action === 'delete') {
            await api(`/live-streams/${id}`, { method: 'DELETE', body: { reason } });
          } else {
            await api(`/live-streams/${id}/${pending?.action ?? 'start'}`, { method: 'POST' });
          }

          await list.reload();
        }}
      />
    </>
  );
}
