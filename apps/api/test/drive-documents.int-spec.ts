import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createTestContext, PNG_1X1, type TestContext, tokenFor } from './helpers';

/** Mais documentos no Drive e remoção da cópia a pedido do titular (DT-120, PEN-080). */
describe('Documentos no Drive e pedido de titular (DT-120)', () => {
  let ctx: TestContext;
  let admin: { token: string; id: string };
  let board: { token: string; id: string };
  let user: { token: string; id: string };
  const driveDir = mkdtempSync(join(tmpdir(), 'fenix-drive-docs-'));
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const key = () => ({ 'Idempotency-Key': `test-${randomUUID()}` });

  async function connect(): Promise<void> {
    const response = await ctx
      .http()
      .post('/api/v1/google-drive/authorization')
      .set(auth(admin.token))
      .expect(200);
    const url = new URL(response.body.url as string);

    await ctx
      .http()
      .post('/api/v1/google-drive/connection')
      .set(auth(admin.token))
      .send({ code: url.searchParams.get('code'), state: url.searchParams.get('state') })
      .expect(200);
  }

  function folderNamed(name: string): string | undefined {
    return readdirSync(driveDir).find((dir) => {
      const meta = join(driveDir, dir, '_pasta.json');

      return existsSync(meta) && JSON.parse(readFileSync(meta, 'utf8')).name === name;
    });
  }

  function filesIn(name: string): string[] {
    const folder = folderNamed(name);

    return folder ? readdirSync(join(driveDir, folder)).filter((f) => f !== '_pasta.json') : [];
  }

  /** Atleta menor com o termo de imagem assinado registrado pela diretoria. */
  async function athleteWithImageAuthorization(): Promise<{ id: string; authId: string }> {
    const athlete = await ctx.prisma.athlete.create({
      data: {
        fullName: `Atleta Drive ${randomUUID().slice(0, 6)}`,
        status: 'ACTIVE',
        birthDate: new Date('2013-08-15T00:00:00Z')
      }
    });
    const term = await ctx.http().get('/api/v1/public/image-authorization-term').expect(200);
    const granted = await ctx
      .http()
      .post(`/api/v1/athletes/${athlete.id}/image-authorizations`)
      .set(auth(board.token))
      .field('termVersionId', term.body.id as string)
      .field('signer', 'GUARDIAN')
      .field('signerName', 'Responsável Drive')
      .field('signedOn', '2026-12-01')
      .field('allowsSiteAndSocial', 'true')
      .field('allowsLiveStreams', 'false')
      .field('allowsNameWithImage', 'false')
      .attach('file', PNG_1X1, 'termo.png')
      .expect(201);

    return { id: athlete.id, authId: granted.body.current.id as string };
  }

  beforeAll(async () => {
    process.env['DRIVE_OUTBOX_DIR'] = driveDir;
    ctx = await createTestContext();
    admin = await tokenFor(ctx, ['admin']);
    board = await tokenFor(ctx, ['board']);
    user = await tokenFor(ctx, ['user']);
    await connect();
  });

  afterAll(async () => {
    // As outras suítes começam sem conta Google conectada.
    await ctx.http().delete('/api/v1/google-drive/connection').set(auth(admin.token));
    delete process.env['DRIVE_OUTBOX_DIR'];
    await ctx.app.close();
    await ctx.prisma.$disconnect();
    rmSync(driveDir, { recursive: true, force: true });
  });

  it('termo de imagem assinado vai para "Documentos de atletas", ligado ao atleta', async () => {
    const { id, authId } = await athleteWithImageAuthorization();
    const path = `/api/v1/athletes/${id}/image-authorizations/${authId}/drive`;

    await ctx.http().post(path).set(auth(user.token)).expect(403);

    const saved = await ctx.http().post(path).set(auth(board.token)).expect(200);

    expect(saved.body.alreadySaved).toBe(false);
    expect(filesIn('Documentos de atletas')).toHaveLength(1);

    const list = await ctx
      .http()
      .get('/api/v1/google-drive/uploads')
      .query({ subjectId: id })
      .set(auth(board.token))
      .expect(200);

    expect(list.body.data).toEqual([
      expect.objectContaining({
        id: saved.body.id,
        kind: 'ATHLETE_DOCUMENT',
        subjectKind: 'ATHLETE',
        subjectId: id,
        removal: null
      })
    ]);
  });

  it('comprovante de mensalidade vai para "Comprovantes de pagamento"', async () => {
    const own = await tokenFor(ctx, ['user', 'athlete']);
    const athlete = await ctx.prisma.athlete.create({
      data: {
        fullName: `Atleta Recibo ${randomUUID().slice(0, 6)}`,
        status: 'ACTIVE',
        userId: own.id
      }
    });
    const plan = await ctx
      .http()
      .post('/api/v1/fee-plans')
      .set(auth(board.token))
      .send({ name: `Plano ${randomUUID().slice(0, 4)}`, amount: '50.00', dueDay: 10 })
      .expect(201);

    await ctx
      .http()
      .post(`/api/v1/athletes/${athlete.id}/fee-plans`)
      .set(auth(board.token))
      .send({ planId: plan.body.id, startsOn: '2020-01-01' })
      .expect(201);

    const month = `${2100 + Math.floor(Math.random() * 50)}-0${1 + Math.floor(Math.random() * 9)}`;

    await ctx
      .http()
      .post('/api/v1/monthly-fees/generate')
      .set(auth(board.token))
      .send({ referenceMonth: month })
      .expect(200);

    const fee = await ctx.prisma.monthlyFee.findFirstOrThrow({ where: { athleteId: athlete.id } });
    const proof = await ctx
      .http()
      .post(`/api/v1/me/monthly-fees/${fee.id}/proof`)
      .set(auth(own.token))
      .set(key())
      .field('amount', '50.00')
      .field('paidOn', '2026-11-09')
      .attach('file', PNG_1X1, 'pix.png')
      .expect(201);
    const paymentId = proof.body.payments[0].id as string;
    const attachmentId = proof.body.payments[0].attachments[0].id as string;
    const path = `/api/v1/payments/${paymentId}/attachments/${attachmentId}/drive`;

    // O atleta vê o próprio comprovante, mas não salva no Drive do clube.
    await ctx.http().post(path).set(auth(own.token)).expect(403);

    const saved = await ctx.http().post(path).set(auth(board.token)).expect(200);
    const row = await ctx.prisma.googleDriveUpload.findUniqueOrThrow({
      where: { id: saved.body.id }
    });

    expect(row).toMatchObject({
      kind: 'PAYMENT_RECEIPT',
      subjectKind: 'ATHLETE',
      subjectId: athlete.id
    });
    expect(filesIn('Comprovantes de pagamento')).toHaveLength(1);
  });

  it('pedido de titular: apaga a cópia no Drive e guarda o motivo; pode salvar de novo', async () => {
    const { id, authId } = await athleteWithImageAuthorization();
    const path = `/api/v1/athletes/${id}/image-authorizations/${authId}/drive`;
    const saved = await ctx.http().post(path).set(auth(board.token)).expect(200);
    const before = filesIn('Documentos de atletas').length;

    await ctx
      .http()
      .post(`/api/v1/google-drive/uploads/${saved.body.id}/removal`)
      .set(auth(user.token))
      .send({ reason: 'Pedido do titular' })
      .expect(403);

    const removed = await ctx
      .http()
      .post(`/api/v1/google-drive/uploads/${saved.body.id}/removal`)
      .set(auth(board.token))
      .send({ reason: 'Pedido do responsável (LGPD, art. 18)' })
      .expect(200);

    expect(removed.body).toMatchObject({
      webViewLink: null,
      removal: { method: 'API', reason: 'Pedido do responsável (LGPD, art. 18)' }
    });
    expect(filesIn('Documentos de atletas')).toHaveLength(before - 1);
    expect(
      await ctx.prisma.auditLog.count({
        where: { action: 'drive.removed', entityId: saved.body.id }
      })
    ).toBe(1);

    const again = await ctx
      .http()
      .post(`/api/v1/google-drive/uploads/${saved.body.id}/removal`)
      .set(auth(board.token))
      .send({ reason: 'De novo' })
      .expect(409);

    expect(again.body.code).toBe('ALREADY_REMOVED');

    // A remoção não apaga o registro nem permite reescrevê-lo.
    await expect(
      ctx.prisma.googleDriveUpload.update({
        where: { id: saved.body.id },
        data: { removalReason: 'outro motivo' }
      })
    ).rejects.toThrow();

    const resaved = await ctx.http().post(path).set(auth(board.token)).expect(200);

    expect(resaved.body).toMatchObject({ alreadySaved: false });
    expect(resaved.body.id).not.toBe(saved.body.id);
  });

  it('cópia de outra conta Google: apaga direto no Drive e registra à mão', async () => {
    const { id, authId } = await athleteWithImageAuthorization();
    const saved = await ctx
      .http()
      .post(`/api/v1/athletes/${id}/image-authorizations/${authId}/drive`)
      .set(auth(board.token))
      .expect(200);

    await connect();

    const refused = await ctx
      .http()
      .post(`/api/v1/google-drive/uploads/${saved.body.id}/removal`)
      .set(auth(board.token))
      .send({ reason: 'Pedido do titular' })
      .expect(409);

    expect(refused.body.code).toBe('DRIVE_OTHER_ACCOUNT');

    const manual = await ctx
      .http()
      .post(`/api/v1/google-drive/uploads/${saved.body.id}/removal`)
      .set(auth(board.token))
      .send({ reason: 'Pedido do titular; apagado no Drive antigo', manual: true })
      .expect(200);

    expect(manual.body.removal).toMatchObject({ method: 'MANUAL' });
  });
});
