import { randomUUID } from 'node:crypto';

import { createTestContext, PNG_1X1, type TestContext, tokenFor } from './helpers';

/** Termo de autorização de uso de imagem e voz (DT-111). */
describe('Autorização de uso de imagem (DT-111)', () => {
  let ctx: TestContext;
  let admin: { token: string; id: string };
  let board: { token: string; id: string };
  let user: { token: string; id: string };
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const uses = { allowsSiteAndSocial: true, allowsLiveStreams: true, allowsNameWithImage: false };

  const term = async () =>
    (await ctx.http().get('/api/v1/public/image-authorization-term').expect(200)).body as {
      id: string;
      version: number;
      content: string;
    };

  async function athlete(birthDate: string | null, userId?: string): Promise<string> {
    const row = await ctx.prisma.athlete.create({
      data: {
        fullName: `Atleta Imagem ${randomUUID().slice(0, 6)}`,
        status: 'ACTIVE',
        birthDate: birthDate === null ? null : new Date(`${birthDate}T00:00:00Z`),
        ...(userId ? { userId } : {})
      }
    });

    return row.id;
  }

  /** Termo assinado no papel, enviado pela diretoria. */
  function grant(id: string, fields: Record<string, string | boolean>, withFile = true) {
    let call = ctx
      .http()
      .post(`/api/v1/athletes/${id}/image-authorizations`)
      .set(auth(board.token));

    for (const [name, value] of Object.entries(fields)) {
      call = call.field(name, String(value));
    }

    return withFile ? call.attach('file', PNG_1X1, 'termo-assinado.png') : call;
  }

  beforeAll(async () => {
    ctx = await createTestContext();
    admin = await tokenFor(ctx, ['admin']);
    board = await tokenFor(ctx, ['board']);
    user = await tokenFor(ctx, ['user']);
  });

  afterAll(async () => {
    await ctx.app.close();
    await ctx.prisma.$disconnect();
  });

  it('o termo é público e começa pelo texto-modelo', async () => {
    const current = await term();

    expect(current.version).toBeGreaterThanOrEqual(1);
    expect(current.content).toContain('YouTube');
    expect(await term()).toEqual(current);
  });

  it('menor: só o responsável, com o termo assinado e na versão em vigor', async () => {
    const id = await athlete('2014-03-10');
    const { id: termVersionId } = await term();
    const base = {
      termVersionId,
      signer: 'GUARDIAN',
      signerName: 'Responsável Teste',
      signedOn: '2026-11-30',
      ...uses
    };

    await grant(id, base).set(auth(user.token)).expect(403);
    expect((await grant(id, base, false).expect(422)).body.code).toBe('FILE_REQUIRED');
    expect((await grant(id, { ...base, signer: 'ATHLETE' }).expect(422)).body.code).toBe(
      'GUARDIAN_REQUIRED'
    );
    expect(
      (
        await grant(id, {
          ...base,
          allowsSiteAndSocial: false,
          allowsLiveStreams: false
        }).expect(422)
      ).body.code
    ).toBe('NO_USE');
    expect((await grant(id, { ...base, termVersionId: randomUUID() }).expect(409)).body.code).toBe(
      'TERM_VERSION_CHANGED'
    );

    const missingBefore = (
      await ctx
        .http()
        .get('/api/v1/image-authorizations/missing')
        .set(auth(board.token))
        .expect(200)
    ).body.total as number;
    const created = await grant(id, base).expect(201);

    expect(created.body).toMatchObject({
      minor: true,
      current: { signer: 'GUARDIAN', method: 'SIGNED_PAPER', uses, hasDocument: true }
    });
    expect(
      (
        await ctx
          .http()
          .get('/api/v1/image-authorizations/missing')
          .set(auth(board.token))
          .expect(200)
      ).body.total
    ).toBe(missingBefore - 1);

    // Cópia assinada: leitura restrita e registrada.
    const authorizationId = created.body.current.id as string;
    const file = await ctx
      .http()
      .get(`/api/v1/athletes/${id}/image-authorizations/${authorizationId}/file`)
      .set(auth(board.token))
      .expect(200);

    expect(Buffer.from(file.body as Buffer)).toEqual(PNG_1X1);
    expect(
      await ctx.prisma.auditLog.count({
        where: { action: 'image_consent.document_read', entityId: id }
      })
    ).toBe(1);

    // Nova autorização substitui a anterior, que fica no histórico.
    const replaced = await grant(id, { ...base, allowsNameWithImage: true }).expect(201);

    expect(replaced.body.history).toHaveLength(2);
    expect(replaced.body.history[1]).toMatchObject({
      id: authorizationId,
      revokeReason: 'Substituída por nova autorização.'
    });

    // A prova da autorização não muda nem some.
    await expect(
      ctx.prisma.imageAuthorization.update({
        where: { id: authorizationId },
        data: { allowsLiveStreams: false }
      })
    ).rejects.toThrow();
    await expect(
      ctx.prisma.imageAuthorization.delete({ where: { id: authorizationId } })
    ).rejects.toThrow();

    const revoked = await ctx
      .http()
      .post(`/api/v1/athletes/${id}/image-authorizations/revocation`)
      .set(auth(board.token))
      .send({ reason: 'Responsável pediu por telefone' })
      .expect(200);

    expect(revoked.body.current).toBeNull();
    await ctx
      .http()
      .post(`/api/v1/athletes/${id}/image-authorizations/revocation`)
      .set(auth(board.token))
      .send({ reason: 'De novo' })
      .expect(409);
  });

  it('maior de idade: autoriza e retira na própria conta', async () => {
    const own = await tokenFor(ctx, ['user', 'athlete']);
    const id = await athlete('1995-06-01', own.id);
    const { id: termVersionId } = await term();

    await ctx.http().get('/api/v1/me/image-authorization').set(auth(user.token)).expect(404);

    const before = await ctx
      .http()
      .get('/api/v1/me/image-authorization')
      .set(auth(own.token))
      .expect(200);

    expect(before.body).toMatchObject({ minor: false, current: null });

    const accepted = await ctx
      .http()
      .post('/api/v1/me/image-authorization')
      .set(auth(own.token))
      .send({ termVersionId, ...uses })
      .expect(200);

    expect(accepted.body.current).toMatchObject({
      signer: 'ATHLETE',
      method: 'ONLINE',
      hasDocument: false,
      uses
    });

    // Assinatura de responsável não vale para maior de idade.
    expect(
      (
        await grant(id, {
          termVersionId,
          signer: 'GUARDIAN',
          signerName: 'Mãe',
          signedOn: '2026-11-30',
          ...uses
        }).expect(422)
      ).body.code
    ).toBe('ATHLETE_IS_ADULT');

    const revoked = await ctx
      .http()
      .post('/api/v1/me/image-authorization/revocation')
      .set(auth(own.token))
      .send({})
      .expect(200);

    expect(revoked.body.current).toBeNull();

    const log = await ctx.prisma.auditLog.findFirstOrThrow({
      where: { action: 'image_consent.revoked', entityId: id }
    });

    expect(log.reason).toBe('Retirada pelo próprio atleta na conta.');
  });

  it('fez 18 depois de o responsável assinar: vale a idade no dia da assinatura', async () => {
    const civil = (date: Date) => date.toISOString().slice(0, 10);
    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
    const birthday = daysAgo(3);

    birthday.setUTCFullYear(birthday.getUTCFullYear() - 18);

    const id = await athlete(civil(birthday));
    const { id: termVersionId } = await term();
    const base = { termVersionId, signerName: 'Mãe Teste', ...uses };

    // Assinado há 10 dias, com 17 anos: vale o termo do responsável, não o do atleta.
    expect(
      (await grant(id, { ...base, signer: 'ATHLETE', signedOn: civil(daysAgo(10)) }).expect(422))
        .body.code
    ).toBe('GUARDIAN_REQUIRED');

    const created = await grant(id, {
      ...base,
      signer: 'GUARDIAN',
      signedOn: civil(daysAgo(10))
    }).expect(201);

    expect(created.body).toMatchObject({ minor: false, current: { signer: 'GUARDIAN' } });

    // Assinado ontem, já com 18 anos: o responsável não assina mais por ele.
    expect(
      (await grant(id, { ...base, signer: 'GUARDIAN', signedOn: civil(daysAgo(1)) }).expect(422))
        .body.code
    ).toBe('ATHLETE_IS_ADULT');
  });

  it('menor com conta não autoriza sozinho, mas pode retirar', async () => {
    const own = await tokenFor(ctx, ['user', 'athlete']);
    const id = await athlete('2011-01-20', own.id);
    const { id: termVersionId } = await term();

    const refused = await ctx
      .http()
      .post('/api/v1/me/image-authorization')
      .set(auth(own.token))
      .send({ termVersionId, ...uses })
      .expect(409);

    expect(refused.body.code).toBe('GUARDIAN_REQUIRED');

    await grant(id, {
      termVersionId,
      signer: 'GUARDIAN',
      signerName: 'Pai Teste',
      signedOn: '2026-11-29',
      ...uses
    }).expect(201);

    const revoked = await ctx
      .http()
      .post('/api/v1/me/image-authorization/revocation')
      .set(auth(own.token))
      .send({ reason: 'Não quero aparecer' })
      .expect(200);

    expect(revoked.body.current).toBeNull();
  });

  it('só a administração publica nova versão; o mesmo texto não cria versão', async () => {
    const current = await term();
    const content = `${current.content}\n\n10. Teste\nCláusula de teste ${randomUUID()}.`;

    await ctx
      .http()
      .put('/api/v1/image-authorization-term')
      .set(auth(board.token))
      .send({ content })
      .expect(403);

    const published = await ctx
      .http()
      .put('/api/v1/image-authorization-term')
      .set(auth(admin.token))
      .send({ content })
      .expect(200);

    expect(published.body.version).toBe(current.version + 1);

    const again = await ctx
      .http()
      .put('/api/v1/image-authorization-term')
      .set(auth(admin.token))
      .send({ content })
      .expect(200);

    expect(again.body.id).toBe(published.body.id);
    expect((await term()).id).toBe(published.body.id);
  });
});
