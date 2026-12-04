import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { AuditService } from '../../../common/audit/audit.service';
import { assertTransition } from '../../../common/domain/state-machine';
import { AppError } from '../../../common/errors/app-error';
import { type Page, pageArgs, type PageQueryDto, toPage } from '../../../common/http/pagination';
import type { Principal, RequestMeta } from '../../../common/http/request-context';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ContentAlertsService } from '../../content/application/content-alerts.service';
import { sanitizeText } from '../../content/domain/content-rules';
import {
  LIVE_STATUS_LABELS,
  LIVE_TRANSITIONS,
  type LiveStatus,
  parseYoutubeVideoId
} from '../domain/live-rules';

export interface LiveStreamInput {
  readonly title: string;
  /** Link do YouTube ou código do vídeo. */
  readonly video: string;
  readonly eventId?: string | null;
  readonly scheduledFor?: string | null;
}

export interface LiveEventRef {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
}

export interface LiveStreamView {
  readonly id: string;
  readonly title: string;
  readonly youtubeVideoId: string;
  readonly status: LiveStatus;
  readonly scheduledFor: string | null;
  readonly startedAt: string | null;
  readonly endedAt: string | null;
  readonly event: LiveEventRef | null;
}

export interface LiveStreamAdminView extends LiveStreamView {
  readonly createdAt: string;
  readonly createdBy: string | null;
  /** Evento vinculado mesmo quando não é público (só no painel). */
  readonly eventIsPublic: boolean;
}

/** O que o site mostra em "Ao vivo". */
export interface LivePage {
  readonly live: LiveStreamView | null;
  readonly upcoming: readonly LiveStreamView[];
  readonly replays: readonly LiveStreamView[];
}

const UPCOMING_LIMIT = 5;
const REPLAYS_LIMIT = 12;
/** Agendada que passou da hora há mais que isto sai de "Próximas" (esquecida). */
const UPCOMING_GRACE_MS = 6 * 3_600_000;

const INCLUDE = {
  event: {
    select: {
      id: true,
      title: true,
      slug: true,
      isPublic: true,
      publishedAt: true,
      deletedAt: true
    }
  },
  createdBy: { select: { name: true } }
} satisfies Prisma.LiveStreamInclude;

type Row = Prisma.LiveStreamGetPayload<{ include: typeof INCLUDE }>;

function eventIsVisible(event: Row['event'], now: Date): boolean {
  return (
    event !== null &&
    event.deletedAt === null &&
    event.isPublic &&
    event.publishedAt !== null &&
    event.publishedAt <= now
  );
}

function toView(row: Row, now: Date): LiveStreamView {
  return {
    id: row.id,
    title: row.title,
    youtubeVideoId: row.youtubeVideoId,
    status: row.status,
    scheduledFor: row.scheduledFor?.toISOString() ?? null,
    startedAt: row.startedAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
    // O site só mostra o evento quando ele mesmo já é público.
    event:
      row.event && eventIsVisible(row.event, now)
        ? { id: row.event.id, title: row.event.title, slug: row.event.slug }
        : null
  };
}

function toAdminView(row: Row): LiveStreamAdminView {
  return {
    ...toView(row, new Date()),
    event: row.event ? { id: row.event.id, title: row.event.title, slug: row.event.slug } : null,
    eventIsPublic: row.event !== null && eventIsVisible(row.event, new Date()),
    createdAt: row.createdAt.toISOString(),
    createdBy: row.createdBy?.name ?? null
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/**
 * Transmissões ao vivo de jogos (DT-109). O vídeo fica no YouTube do clube; o sistema guarda
 * só o código do vídeo, mostra o player em "Ao vivo" e avisa quem pediu avisos de eventos
 * quando a transmissão entra no ar.
 */
@Injectable()
export class LiveStreamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly alerts: ContentAlertsService
  ) {}

  private async validated(input: LiveStreamInput): Promise<{
    title: string;
    youtubeVideoId: string;
    eventId: string | null;
    scheduledFor: Date | null;
  }> {
    const title = sanitizeText(input.title).replace(/\s+/g, ' ');

    if (title.length < 3) {
      throw AppError.validation('INVALID_TITLE', 'Dê um título à transmissão.', [
        { field: 'title', code: 'minLength', message: 'Use ao menos 3 caracteres.' }
      ]);
    }

    const youtubeVideoId = parseYoutubeVideoId(input.video);

    if (youtubeVideoId === null) {
      throw AppError.validation(
        'INVALID_VIDEO',
        'Cole o link da transmissão do YouTube (ex.: https://youtube.com/live/…).',
        [
          {
            field: 'video',
            code: 'youtube',
            message: 'Use o link de "Compartilhar" da transmissão no YouTube.'
          }
        ]
      );
    }

    const eventId = input.eventId ?? null;

    if (eventId !== null) {
      const event = await this.prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { id: true }
      });

      if (event === null) {
        throw AppError.validation('EVENT_NOT_FOUND', 'Evento não encontrado.', [
          { field: 'eventId', code: 'exists', message: 'Escolha um evento da agenda.' }
        ]);
      }
    }

    return {
      title: title.slice(0, 180),
      youtubeVideoId,
      eventId,
      scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null
    };
  }

  private async load(id: string): Promise<Row> {
    const row = await this.prisma.liveStream.findFirst({
      where: { id, deletedAt: null },
      include: INCLUDE
    });

    if (row === null) {
      throw AppError.notFound('Transmissão não encontrada.');
    }

    return row;
  }

  async list(query: PageQueryDto): Promise<Page<LiveStreamAdminView>> {
    const { skip, take, page, pageSize } = pageArgs(query);
    const where = { deletedAt: null };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.liveStream.findMany({
        where,
        include: INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      this.prisma.liveStream.count({ where })
    ]);

    // Na página: no ar primeiro, depois agendadas, depois encerradas.
    const rank: Record<LiveStatus, number> = { LIVE: 0, SCHEDULED: 1, ENDED: 2 };
    const items = rows
      .map(toAdminView)
      .sort((a, b) => rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt));

    return toPage(items, total, page, pageSize);
  }

  async get(id: string): Promise<LiveStreamAdminView> {
    return toAdminView(await this.load(id));
  }

  async create(
    actor: Principal,
    input: LiveStreamInput,
    meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    const data = await this.validated(input);
    const created = await this.prisma.liveStream.create({
      data: { ...data, createdById: actor.userId },
      include: INCLUDE
    });

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'live.created',
      entityType: 'LiveStream',
      entityId: created.id,
      after: { ...data, scheduledFor: data.scheduledFor?.toISOString() ?? null },
      meta
    });

    return toAdminView(created);
  }

  async update(
    actor: Principal,
    id: string,
    input: LiveStreamInput,
    meta: RequestMeta
  ): Promise<LiveStreamAdminView> {
    const current = await this.load(id);
    const data = await this.validated(input);
    const updated = await this.prisma.liveStream.update({
      where: { id },
      data,
      include: INCLUDE
    });

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'live.updated',
      entityType: 'LiveStream',
      entityId: id,
      before: {
        title: current.title,
        youtubeVideoId: current.youtubeVideoId,
        eventId: current.eventId,
        scheduledFor: current.scheduledFor?.toISOString() ?? null
      },
      after: { ...data, scheduledFor: data.scheduledFor?.toISOString() ?? null },
      meta
    });

    return toAdminView(updated);
  }

  /** Coloca no ar; só uma transmissão no ar por vez (índice único no banco). */
  async start(actor: Principal, id: string, meta: RequestMeta): Promise<LiveStreamAdminView> {
    await this.transition(actor, id, 'LIVE', meta);
    // Fora da transação: falha ao avisar nunca tira a transmissão do ar.
    await this.alerts.liveStream(id);

    return this.get(id);
  }

  async end(actor: Principal, id: string, meta: RequestMeta): Promise<LiveStreamAdminView> {
    await this.transition(actor, id, 'ENDED', meta);

    return this.get(id);
  }

  private async transition(
    actor: Principal,
    id: string,
    to: LiveStatus,
    meta: RequestMeta
  ): Promise<void> {
    const current = await this.load(id);

    assertTransition(LIVE_TRANSITIONS, current.status, to, LIVE_STATUS_LABELS);

    const now = new Date();
    let count: number;

    try {
      // Condicional: dois cliques ao mesmo tempo não mudam a situação duas vezes.
      ({ count } = await this.prisma.liveStream.updateMany({
        where: { id, status: current.status, deletedAt: null },
        data: to === 'LIVE' ? { status: to, startedAt: now } : { status: to, endedAt: now }
      }));
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw AppError.conflict(
          'ANOTHER_LIVE',
          'Já há uma transmissão no ar. Encerre-a antes de começar outra.'
        );
      }

      throw error;
    }

    if (count === 0) {
      throw AppError.conflict(
        'CONCURRENT_UPDATE',
        'A transmissão mudou enquanto você mexia. Atualize a página.'
      );
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: to === 'LIVE' ? 'live.started' : 'live.ended',
      entityType: 'LiveStream',
      entityId: id,
      before: { status: current.status },
      after: { status: to },
      meta
    });
  }

  /** Exclusão lógica; a que está no ar precisa ser encerrada antes. */
  async remove(actor: Principal, id: string, reason: string, meta: RequestMeta): Promise<void> {
    const current = await this.load(id);

    if (current.status === 'LIVE') {
      throw AppError.conflict('LIVE_NOW', 'Encerre a transmissão antes de excluí-la.');
    }

    const { count } = await this.prisma.liveStream.updateMany({
      where: { id, deletedAt: null, status: { not: 'LIVE' } },
      data: { deletedAt: new Date() }
    });

    if (count === 0) {
      throw AppError.conflict(
        'CONCURRENT_UPDATE',
        'A transmissão mudou enquanto você mexia. Atualize a página.'
      );
    }

    await this.audit.record({
      actorUserId: actor.userId,
      action: 'live.deleted',
      entityType: 'LiveStream',
      entityId: id,
      reason,
      before: { title: current.title, status: current.status },
      meta
    });
  }

  /** Página pública: a que está no ar, as próximas e as gravações das encerradas. */
  async publicPage(now: Date = new Date()): Promise<LivePage> {
    const [live, upcoming, replays] = await Promise.all([
      this.prisma.liveStream.findFirst({
        where: { status: 'LIVE', deletedAt: null },
        include: INCLUDE
      }),
      this.prisma.liveStream.findMany({
        where: {
          status: 'SCHEDULED',
          deletedAt: null,
          // Sem horário definido também aparece, como "Horário a confirmar", depois das datadas.
          OR: [
            { scheduledFor: null },
            { scheduledFor: { gte: new Date(now.getTime() - UPCOMING_GRACE_MS) } }
          ]
        },
        include: INCLUDE,
        orderBy: [{ scheduledFor: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
        take: UPCOMING_LIMIT
      }),
      this.prisma.liveStream.findMany({
        where: { status: 'ENDED', deletedAt: null },
        include: INCLUDE,
        orderBy: { startedAt: 'desc' },
        take: REPLAYS_LIMIT
      })
    ]);

    return {
      live: live ? toView(live, now) : null,
      upcoming: upcoming.map((row) => toView(row, now)),
      replays: replays.map((row) => toView(row, now))
    };
  }
}
