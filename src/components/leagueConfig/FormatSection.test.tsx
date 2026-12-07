import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FormatSection from './FormatSection';
import * as leaguesApi from '../../api/leagues';
import type { LeagueDetail, MatchDto, ScheduleResponse } from '../../api/leagues';
import { useToastStore } from '../../store/toastStore';

vi.mock('../../api/leagues', async (importOriginal) => ({
  ...(await importOriginal<typeof leaguesApi>()),
  updateLeagueFormat: vi.fn(),
}));
const updateLeagueFormat = vi.mocked(leaguesApi.updateLeagueFormat);

const LEAGUE: LeagueDetail = {
  id: 'l1', name: 'Copa', createdBy: 'ash', status: 'ACTIVE',
  members: [{ username: 'ash', leagueRole: 'ADMIN' }],
};
const EXPRESS: LeagueDetail = { ...LEAGUE, format: 'EXPRESS', expressWeekend: '2026-12-12' };

const schedule = (matches: MatchDto[] = []): ScheduleResponse => ({
  leagueId: 'l1', format: 'EXPRESS', expressWeekend: '2026-12-12', stealWindowOpen: true, swapWindowOpen: true,
  jornadas: [{ roundNumber: 1, matches }],
});
const match = (status: MatchDto['status']): MatchDto => ({ id: 'm1', player1: 'ash', player2: 'misty', status });

function renderSection(props: Partial<Parameters<typeof FormatSection>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <FormatSection leagueId="l1" league={LEAGUE} isAdmin draftInProgress={false} schedule={null} {...props} />
    </QueryClientProvider>,
  );
}

describe('FormatSection', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
    updateLeagueFormat.mockReset().mockResolvedValue(undefined);
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('el admin pasa la liga a express con el primer finde', async () => {
    renderSection();

    const save = screen.getByRole('button', { name: 'Guardar formato' });
    expect(save).toBeDisabled();

    await userEvent.click(screen.getByRole('radio', { name: 'Express' }));
    expect(screen.getByLabelText('Fin de semana del torneo')).toHaveValue('2026-12-12');
    await userEvent.click(save);

    await waitFor(() => expect(updateLeagueFormat).toHaveBeenCalledWith('l1', 'EXPRESS', '2026-12-12'));
    await waitFor(() => expect(useToastStore.getState().toasts.map((t) => t.message)).toContain('Formato guardado'));
  });

  it('con calendario, mover el finde pide confirmación y solo guarda al confirmar', async () => {
    renderSection({ league: EXPRESS, schedule: schedule([match('PENDING')]) });

    await userEvent.selectOptions(screen.getByLabelText('Fin de semana del torneo'), '2026-12-19');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar formato' }));

    const dialog = screen.getByRole('alertdialog', { name: '¿Mover el torneo?' });
    expect(dialog).toHaveTextContent('Se borran las alineaciones ya declaradas y se avisa a todos los jugadores.');
    expect(updateLeagueFormat).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Mover el torneo' }));
    await waitFor(() => expect(updateLeagueFormat).toHaveBeenCalledWith('l1', 'EXPRESS', '2026-12-19'));
  });

  it('mientras carga el calendario no se guarda (no se sabría si hay que confirmar)', async () => {
    renderSection({ league: EXPRESS, schedule: undefined, scheduleLoading: true });

    await userEvent.selectOptions(screen.getByLabelText('Fin de semana del torneo'), '2026-12-19');

    expect(screen.getByRole('button', { name: 'Guardar formato' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Normal' })).toBeDisabled();
  });

  it('con calendario el formato no se cambia', () => {
    renderSection({ league: EXPRESS, schedule: schedule() });

    expect(screen.getByRole('radio', { name: 'Normal' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Express' })).toBeDisabled();
    expect(screen.getByText('El formato solo se puede cambiar hasta que termine el draft.')).toBeInTheDocument();
    expect(screen.getByLabelText('Fin de semana del torneo')).toBeEnabled();
  });

  it('con el draft en curso solo se mueve el finde', () => {
    renderSection({ league: EXPRESS, draftInProgress: true });

    expect(screen.getByRole('radio', { name: 'Normal' })).toBeDisabled();
    expect(screen.getByText('Con el draft en curso solo se puede mover el fin de semana.')).toBeInTheDocument();
    expect(screen.getByLabelText('Fin de semana del torneo')).toBeEnabled();
  });

  it('con resultados el finde ya no se mueve', () => {
    renderSection({ league: EXPRESS, schedule: schedule([match('COMPLETED')]) });

    expect(screen.getByLabelText('Fin de semana del torneo')).toBeDisabled();
    expect(screen.getByText('Con resultados ya no se puede mover el torneo.')).toBeInTheDocument();
  });

  it('quien no es admin solo ve el formato', () => {
    renderSection({ league: EXPRESS, isAdmin: false });

    expect(screen.getByText('Express · sáb 12 y dom 13 dic')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar formato' })).not.toBeInTheDocument();
  });

  it('quien no es admin en una liga normal ve "Normal"', () => {
    renderSection({ isAdmin: false });
    expect(screen.getByText('Normal')).toBeInTheDocument();
  });
});
