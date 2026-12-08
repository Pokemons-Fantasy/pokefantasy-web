import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from './client';
import { createLeague, updateLeagueFormat } from './leagues';

vi.mock('./client', () => ({
  apiClient: { put: vi.fn(), get: vi.fn(), delete: vi.fn(), post: vi.fn() },
}));
const mockedPost = vi.mocked(apiClient.post);
const mockedPut = vi.mocked(apiClient.put);

describe('formato de liga', () => {
  beforeEach(() => {
    mockedPost.mockReset();
    mockedPut.mockReset();
  });

  it('createLeague_mandaFormatoYFinde', async () => {
    mockedPost.mockResolvedValue({ data: 'l1' });

    await expect(createLeague('Copa', 'EXPRESS', '2026-12-12')).resolves.toBe('l1');

    expect(mockedPost).toHaveBeenCalledWith('/v1/leagues', { name: 'Copa', format: 'EXPRESS', expressWeekend: '2026-12-12' });
  });

  it('createLeague_soloNombre', async () => {
    mockedPost.mockResolvedValue({ data: 'l2' });

    await createLeague('Liga');

    expect(mockedPost).toHaveBeenCalledWith('/v1/leagues', { name: 'Liga' });
  });

  it('updateLeagueFormat_put', async () => {
    mockedPut.mockResolvedValue({ data: undefined });

    await updateLeagueFormat('l1', 'EXPRESS', '2026-12-19');

    expect(mockedPut).toHaveBeenCalledWith('/v1/leagues/l1/format', { format: 'EXPRESS', expressWeekend: '2026-12-19' });
  });
});
