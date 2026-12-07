import { fireEvent, render, screen } from '@testing-library/react';

import { ApiError } from '../lib/api-client';
import { SaveToDrive } from './save-to-drive';

let permissions: string[] = [];
let mode: 'off' | 'outbox' | 'google' = 'google';
const api = jest.fn();

jest.mock('../lib/auth-context', () => ({
  useAuth: () => ({ can: (code: string) => permissions.includes(code) })
}));
jest.mock('../lib/use-resource', () => ({
  useResource: (path: string | null) => ({ data: path ? { mode, connection: null } : null })
}));
jest.mock('../lib/api-client', () => ({
  ...jest.requireActual('../lib/api-client'),
  api: (...args: unknown[]) => api(...args)
}));

describe('Salvar no Drive (DT-118)', () => {
  beforeEach(() => {
    permissions = ['drive.save'];
    mode = 'google';
    api.mockReset();
  });

  it('não aparece sem permissão nem com o Drive desligado no servidor', () => {
    permissions = [];
    const { rerender } = render(<SaveToDrive path="/reports/athletes/drive" />);

    expect(screen.queryByRole('button')).toBeNull();

    permissions = ['drive.save'];
    mode = 'off';
    rerender(<SaveToDrive path="/reports/athletes/drive" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('envia com os filtros e mostra o link do Drive', async () => {
    api.mockResolvedValue({
      id: '1',
      fileName: 'fenix-athletes.csv',
      webViewLink: 'https://drive.google.com/file/d/abc/view',
      alreadySaved: false,
      savedAt: '2026-12-03T12:00:00Z'
    });
    render(<SaveToDrive path="/reports/cash/drive" query={{ from: '2026-11-01' }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Salvar no Drive' }));

    expect(await screen.findByRole('link', { name: 'Abrir no Drive' })).toHaveAttribute(
      'href',
      'https://drive.google.com/file/d/abc/view'
    );
    expect(api).toHaveBeenCalledWith('/reports/cash/drive', {
      method: 'POST',
      query: { from: '2026-11-01' }
    });
  });

  it('avisa quando o arquivo já estava no Drive e mostra o erro da API', async () => {
    api.mockResolvedValueOnce({
      id: '1',
      fileName: 'recibo.png',
      webViewLink: null,
      alreadySaved: true,
      savedAt: '2026-12-03T12:00:00Z'
    });
    render(<SaveToDrive path="/x/drive" />);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByText(/já estava no Drive/)).toBeInTheDocument();

    api.mockRejectedValueOnce(
      new ApiError({
        status: 409,
        code: 'DRIVE_NOT_CONNECTED',
        title: 'Conflito',
        detail: 'A conta Google do clube ainda não foi conectada.'
      })
    );
    fireEvent.click(screen.getByRole('button'));
    expect(
      await screen.findByText('A conta Google do clube ainda não foi conectada.')
    ).toBeInTheDocument();
  });
});
