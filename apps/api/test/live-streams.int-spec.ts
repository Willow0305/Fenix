import { randomUUID } from 'node:crypto';

import { createTestContext, type TestContext, tokenFor } from './helpers';

/** Transmissão ao vivo de jogos pelo YouTube (DT-117). */
describe('Ao vivo (DT-117)', () => {
  let ctx: TestContext;
  let board: { token: string; id: string };
  let fan: { token: string; id: string };
  let quiet: { token: string; id: string };
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const video = 'dQw4w9WgXcQ';
  const other = 'aBcDeFgHiJ0';

  async function create(body: Record<string, unknown>): Promise<string> {
    const created = await ctx
      .http()
      .post('/api/v1/live-streams')
      .set(auth(board.token))
      .send(body)
      .expect(201);

    return created.body.id as string;
  }

  const page = async () =>
    (await ctx.http().get('/api/v1/public/live-streams').expect(200)).body as {
      live: { id: string; youtubeVideoId: string; event: unknown } | null;
      upcoming: { id: string }[];
      replays: { id: string }[];
    };

  beforeAll(async () => {
    ctx = await createTestContext();
    board = await tokenFor(ctx, ['board']);
    fan = await tokenFor(ctx, ['user']);
    quiet = await tokenFor(ctx, ['user']);

    // Só "fan" pediu avisos de "Eventos e jogos".
    await ctx
      .http()
      .put('/api/v1/me/notifications/preferences')
      .set(auth(fan.token))
      .send({ items: [{ category: 'EVENTS', channel: 'EMAIL', enabled: true }] })
      .expect(200);
  });

  afterAll(async () => {
    await ctx.app.close();
    await ctx.prisma.$disconnect();
  });

  it('só a diretoria cadastra; link que não é do YouTube é recusado', async () => {
    await ctx.http().get('/api/v1/live-streams').expect(401);
    await ctx
      .http()
      .post('/api/v1/live-streams')
      .set(auth(fan.token))
      .send({ title: 'Final', video })
      .expect(403);

    const refused = await ctx
      .http()
      .post('/api/v1/live-streams')
      .set(auth(board.token))
      .send({ title: 'Final', video: `https://vimeo.com/${video}` })
      .expect(422);

    expect(refused.body.code).toBe('INVALID_VIDEO');
    expect(refused.body.errors[0].field).toBe('video');
  });

  it('agendada aparece em "Próximas"; no ar avisa quem pediu, uma vez; uma por vez', async () => {
    const id = await create({
      title: `Fênix x Rivais ${randomUUID().slice(0, 4)}`,
      video: `https://youtu.be/${video}?si=compartilhado`,
      scheduledFor: new Date(Date.now() + 3_600_000).toISOString()
    });
    const second = await create({ title: 'Outra quadra', video: other });

    expect((await page()).upcoming.map((item) => item.id)).toEqual(
      expect.arrayContaining([id, second])
    );
    expect((await page()).live).toBeNull();

    const started = await ctx
      .http()
      .post(`/api/v1/live-streams/${id}/start`)
      .set(auth(board.token))
      .expect(200);

    expect(started.body).toMatchObject({ status: 'LIVE', youtubeVideoId: video });
    expect((await page()).live).toMatchObject({ id, youtubeVideoId: video });

    const notices = await ctx.prisma.notification.findMany({
      where: { type: 'content.live', deduplicationKey: { startsWith: `content-live:${id}:` } }
    });

    expect(notices.map((n) => n.userId)).toContain(fan.id);
    expect(notices.map((n) => n.userId)).not.toContain(quiet.id);
    expect(notices.find((n) => n.userId === fan.id)).toMatchObject({
      payload: { link: '/ao-vivo' }
    });

    const busy = await ctx
      .http()
      .post(`/api/v1/live-streams/${second}/start`)
      .set(auth(board.token))
      .expect(409);

    expect(busy.body.code).toBe('ANOTHER_LIVE');

    const deleting = await ctx
      .http()
      .delete(`/api/v1/live-streams/${id}`)
      .set(auth(board.token))
      .send({ reason: 'teste de exclusão' })
      .expect(409);

    expect(deleting.body.code).toBe('LIVE_NOW');

    await ctx.http().post(`/api/v1/live-streams/${id}/end`).set(auth(board.token)).expect(200);

    const again = await ctx
      .http()
      .post(`/api/v1/live-streams/${id}/start`)
      .set(auth(board.token))
      .expect(409);

    expect(again.body.code).toBe('INVALID_TRANSITION');
    expect((await page()).live).toBeNull();
    expect((await page()).replays.map((item) => item.id)).toContain(id);
    // Encerrada não avisa de novo.
    expect(
      await ctx.prisma.notification.count({
        where: { deduplicationKey: `content-live:${id}:${fan.id}` }
      })
    ).toBe(1);

    const actions = await ctx.prisma.auditLog.findMany({
      where: { entityType: 'LiveStream', entityId: id },
      select: { action: true }
    });

    expect(actions.map((a) => a.action).sort()).toEqual([
      'live.created',
      'live.ended',
      'live.started'
    ]);

    await ctx
      .http()
      .delete(`/api/v1/live-streams/${second}`)
      .set(auth(board.token))
      .send({ reason: 'quadra sem transmissão' })
      .expect(204);
    expect((await page()).upcoming.map((item) => item.id)).not.toContain(second);
  });

  it('evento vinculado só aparece no site quando é público', async () => {
    const event = await ctx.prisma.event.create({
      data: {
        title: 'Amistoso interno',
        slug: `amistoso-${randomUUID()}`,
        type: 'MATCH',
        status: 'SCHEDULED',
        startsAt: new Date(Date.now() + 86_400_000),
        isPublic: false
      }
    });
    const id = await create({ title: 'Amistoso', video, eventId: event.id });

    const admin = await ctx.http().get(`/api/v1/live-streams`).set(auth(board.token)).expect(200);

    expect(admin.body.data.find((item: { id: string }) => item.id === id)).toMatchObject({
      event: { id: event.id },
      eventIsPublic: false
    });

    await ctx.http().post(`/api/v1/live-streams/${id}/start`).set(auth(board.token)).expect(200);
    expect((await page()).live).toMatchObject({ id, event: null });

    await ctx.prisma.event.update({
      where: { id: event.id },
      data: { isPublic: true, publishedAt: new Date() }
    });
    expect((await page()).live).toMatchObject({ event: { slug: event.slug } });

    await ctx.http().post(`/api/v1/live-streams/${id}/end`).set(auth(board.token)).expect(200);
  });

  it('o banco recusa código de vídeo inválido e duas no ar', async () => {
    await expect(
      ctx.prisma.liveStream.create({ data: { title: 'x', youtubeVideoId: 'curto' } })
    ).rejects.toThrow();

    const now = new Date();

    await ctx.prisma.liveStream.create({
      data: { title: 'A', youtubeVideoId: video, status: 'LIVE', startedAt: now }
    });
    await expect(
      ctx.prisma.liveStream.create({
        data: { title: 'B', youtubeVideoId: other, status: 'LIVE', startedAt: now }
      })
    ).rejects.toThrow();
    await ctx.prisma.liveStream.updateMany({
      where: { status: 'LIVE' },
      data: { status: 'ENDED', endedAt: now }
    });
  });
});
