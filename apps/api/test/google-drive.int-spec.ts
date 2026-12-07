import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createTestContext, PNG_1X1, type TestContext, tokenFor } from './helpers';

/** Google Drive do clube com o botão "Salvar no Drive" (DT-118), com o Google simulado. */
describe('Google Drive (DT-118)', () => {
  let ctx: TestContext;
  let admin: { token: string; id: string };
  let board: { token: string; id: string };
  let user: { token: string; id: string };
  const driveDir = mkdtempSync(join(tmpdir(), 'fenix-drive-int-'));
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const key = () => ({ 'Idempotency-Key': `test-${randomUUID()}` });

  /** Pede a autorização e devolve o que o Google mandaria de volta ao painel. */
  async function authorize(token: string): Promise<{ code: string; state: string }> {
    const response = await ctx
      .http()
      .post('/api/v1/google-drive/authorization')
      .set(auth(token))
      .expect(200);
    const url = new URL(response.body.url as string);

    expect(url.pathname).toBe('/admin/configuracoes/google-drive');

    return {
      code: url.searchParams.get('code') ?? '',
      state: url.searchParams.get('state') ?? ''
    };
  }

  /** Pasta simulada pelo nome gravado em `_pasta.json`. */
  function folderNamed(name: string): string | undefined {
    return readdirSync(driveDir).find((dir) => {
      const meta = join(driveDir, dir, '_pasta.json');

      return existsSync(meta) && JSON.parse(readFileSync(meta, 'utf8')).name === name;
    });
  }

  beforeAll(async () => {
    process.env['DRIVE_OUTBOX_DIR'] = driveDir;
    ctx = await createTestContext();
    admin = await tokenFor(ctx, ['admin']);
    board = await tokenFor(ctx, ['board']);
    user = await tokenFor(ctx, ['user']);
  });

  afterAll(async () => {
    delete process.env['DRIVE_OUTBOX_DIR'];
    await ctx.app.close();
    await ctx.prisma.$disconnect();
    rmSync(driveDir, { recursive: true, force: true });
  });

  it('sem conta conectada: diretoria vê a situação, mas não conecta nem salva', async () => {
    const status = await ctx.http().get('/api/v1/google-drive').set(auth(board.token)).expect(200);

    expect(status.body).toEqual({ mode: 'outbox', connection: null });
    await ctx.http().get('/api/v1/google-drive').set(auth(user.token)).expect(403);
    await ctx.http().post('/api/v1/google-drive/authorization').set(auth(board.token)).expect(403);

    const save = await ctx
      .http()
      .post('/api/v1/reports/athletes/drive')
      .set(auth(board.token))
      .expect(409);

    expect(save.body.code).toBe('DRIVE_NOT_CONNECTED');
  });

  it('conecta só com o "state" de quem pediu; token fica cifrado', async () => {
    const back = await authorize(admin.token);
    const other = await tokenFor(ctx, ['admin']);

    const stolen = await ctx
      .http()
      .post('/api/v1/google-drive/connection')
      .set(auth(other.token))
      .send(back)
      .expect(422);

    expect(stolen.body.code).toBe('DRIVE_STATE_INVALID');
    await ctx
      .http()
      .post('/api/v1/google-drive/connection')
      .set(auth(admin.token))
      .send({ ...back, state: `${back.state}x` })
      .expect(422);

    const connected = await ctx
      .http()
      .post('/api/v1/google-drive/connection')
      .set(auth(admin.token))
      .send(back)
      .expect(200);

    expect(connected.body.connection).toMatchObject({
      status: 'ACTIVE',
      accountEmail: 'drive-de-teste@fenix.example'
    });

    const row = await ctx.prisma.googleDriveConnection.findFirstOrThrow({
      where: { status: 'ACTIVE' }
    });

    expect(row.refreshTokenEncrypted).toMatch(/^v1\./);
    expect(row.refreshTokenEncrypted).not.toContain('outbox-');
  });

  it('relatório: salva o CSV na pasta "Relatórios" e registra o destino', async () => {
    await ctx.http().post('/api/v1/reports/athletes/drive').set(auth(user.token)).expect(403);

    const saved = await ctx
      .http()
      .post('/api/v1/reports/athletes/drive')
      .set(auth(board.token))
      .expect(200);

    expect(saved.body).toMatchObject({ alreadySaved: false, webViewLink: null });
    expect(saved.body.fileName).toMatch(/^fenix-athletes-.*\.csv$/);

    const folder = folderNamed('Relatórios');

    expect(folder).toBeDefined();
    expect(readdirSync(join(driveDir, folder ?? '')).some((f) => f.endsWith('.csv'))).toBe(true);

    const upload = await ctx.prisma.googleDriveUpload.findUniqueOrThrow({
      where: { id: saved.body.id }
    });

    expect(upload).toMatchObject({ kind: 'REPORT_CSV', uploadedById: board.id });
    expect(
      await ctx.prisma.auditLog.count({
        where: {
          action: 'report.exported',
          actorUserId: board.id,
          metadata: { equals: { destination: 'drive' } }
        }
      })
    ).toBe(1);
    expect(
      await ctx.prisma.auditLog.count({
        where: { action: 'drive.saved', entityId: saved.body.id }
      })
    ).toBe(1);

    // O registro do envio é histórico.
    await expect(
      ctx.prisma.googleDriveUpload.delete({ where: { id: saved.body.id } })
    ).rejects.toThrow();
  });

  it('comprovante do Caixa: salva uma vez; repetir devolve o mesmo envio', async () => {
    const account = await ctx
      .http()
      .post('/api/v1/finance/accounts')
      .set(auth(board.token))
      .send({ name: `Conta Drive ${randomUUID().slice(0, 6)}`, type: 'BANK' })
      .expect(201);
    const category = await ctx.prisma.financialCategory.findUniqueOrThrow({
      where: { code: 'transporte' }
    });
    const created = await ctx
      .http()
      .post('/api/v1/finance/transactions')
      .set(auth(board.token))
      .set(key())
      .send({
        accountId: account.body.id,
        categoryId: category.id,
        direction: 'EXPENSE',
        amount: '42.00',
        occurredOn: '2026-11-05',
        description: 'Van para o jogo',
        confirmNow: true
      })
      .expect(201);
    const attached = await ctx
      .http()
      .post(`/api/v1/finance/transactions/${created.body.id}/attachments`)
      .set(auth(board.token))
      .attach('file', PNG_1X1, 'recibo.png')
      .expect(201);
    const path = `/api/v1/finance/transactions/${created.body.id}/attachments/${attached.body.attachments[0].id}/drive`;

    const first = await ctx.http().post(path).set(auth(board.token)).expect(200);
    const second = await ctx.http().post(path).set(auth(board.token)).expect(200);

    expect(first.body.alreadySaved).toBe(false);
    expect(second.body).toMatchObject({ alreadySaved: true, id: first.body.id });

    const folder = folderNamed('Comprovantes do Caixa') ?? '';
    const files = readdirSync(join(driveDir, folder)).filter((f) => f !== '_pasta.json');

    expect(files).toHaveLength(1);
    expect(readFileSync(join(driveDir, folder, files[0] ?? ''))).toEqual(PNG_1X1);
  });

  it('prestação de contas: o mesmo PDF do download vai para "Prestação de contas"', async () => {
    const year = 1960 + Math.floor(Math.random() * 20);
    const issued = await ctx
      .http()
      .post('/api/v1/accountability-reports')
      .set(auth(board.token))
      .set(key())
      .send({ from: `${year}-01-01`, to: `${year}-01-31` })
      .expect(201);

    const saved = await ctx
      .http()
      .post(`/api/v1/accountability-reports/${issued.body.id}/drive`)
      .set(auth(board.token))
      .expect(200);

    expect(saved.body.fileName).toMatch(/\.pdf$/);

    const folder = folderNamed('Prestação de contas') ?? '';
    const pdf = readdirSync(join(driveDir, folder)).find((f) => f.endsWith('.pdf')) ?? '';

    expect(
      readFileSync(join(driveDir, folder, pdf))
        .subarray(0, 5)
        .toString()
    ).toBe('%PDF-');
    // Salvar no Drive não conta como download.
    expect(
      await ctx.prisma.auditLog.count({
        where: { action: 'accountability.downloaded', entityId: issued.body.id }
      })
    ).toBe(0);
  });

  it('pasta apagada no Drive é criada de novo', async () => {
    const folder = folderNamed('Relatórios') ?? '';

    rmSync(join(driveDir, folder), { recursive: true, force: true });

    await ctx.http().post('/api/v1/reports/athletes/drive').set(auth(board.token)).expect(200);
    expect(folderNamed('Relatórios')).toBeDefined();
  });

  it('acesso retirado no Google: pede para conectar de novo', async () => {
    const back = await authorize(admin.token);

    await ctx
      .http()
      .post('/api/v1/google-drive/connection')
      .set(auth(admin.token))
      .send({ ...back, code: 'outbox-revogado' })
      .expect(200);

    // A conta anterior foi substituída e perdeu o token.
    expect(
      await ctx.prisma.googleDriveConnection.count({
        where: { status: 'DISCONNECTED', refreshTokenEncrypted: null }
      })
    ).toBeGreaterThanOrEqual(1);

    const refused = await ctx
      .http()
      .post('/api/v1/reports/athletes/drive')
      .set(auth(board.token))
      .expect(409);

    expect(refused.body.code).toBe('DRIVE_RECONNECT');

    const status = await ctx.http().get('/api/v1/google-drive').set(auth(board.token)).expect(200);

    expect(status.body.connection.status).toBe('NEEDS_RECONNECT');
    expect(await ctx.prisma.auditLog.count({ where: { action: 'drive.access_lost' } })).toBe(1);
  });

  it('desconectar apaga o token e mantém o histórico de envios', async () => {
    await ctx.http().delete('/api/v1/google-drive/connection').set(auth(board.token)).expect(403);

    const disconnected = await ctx
      .http()
      .delete('/api/v1/google-drive/connection')
      .set(auth(admin.token))
      .expect(200);

    expect(disconnected.body.connection).toBeNull();
    expect(
      await ctx.prisma.googleDriveConnection.count({
        where: { status: { not: 'DISCONNECTED' } }
      })
    ).toBe(0);

    const uploads = await ctx
      .http()
      .get('/api/v1/google-drive/uploads')
      .set(auth(board.token))
      .expect(200);

    expect(uploads.body.meta.total).toBeGreaterThanOrEqual(4);
    expect(uploads.body.data[0].currentAccount).toBe(false);
    await ctx.http().delete('/api/v1/google-drive/connection').set(auth(admin.token)).expect(409);
  });
});
