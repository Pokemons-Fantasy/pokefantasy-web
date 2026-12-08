import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CreateLeagueModal from './CreateLeagueModal';

describe('CreateLeagueModal', () => {
  beforeEach(() => {
    // Miércoles 9 de diciembre de 2026: el primer finde es el del sábado 12
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('por defecto crea una liga normal, sin finde', async () => {
    const onConfirm = vi.fn();
    render(<CreateLeagueModal onConfirm={onConfirm} onClose={vi.fn()} />);

    expect(screen.getByRole('radio', { name: 'Normal' })).toBeChecked();
    expect(screen.queryByLabelText('Fin de semana del torneo')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nombre de la liga'), 'Liga');
    await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

    expect(onConfirm).toHaveBeenCalledWith('Liga', 'STANDARD', undefined);
  });

  it('express pide el finde y crea con el primero', async () => {
    const onConfirm = vi.fn();
    render(<CreateLeagueModal onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'Express' }));

    expect(screen.getByText('Todo el torneo se juega en un fin de semana, a una vuelta.')).toBeInTheDocument();
    const select = screen.getByLabelText('Fin de semana del torneo');
    expect(select).toHaveValue('2026-12-12');
    expect(screen.getByRole('option', { name: 'sáb 12 y dom 13 dic' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Nombre de la liga'), 'Copa');
    await userEvent.click(screen.getByRole('button', { name: 'Crear' }));

    expect(onConfirm).toHaveBeenCalledWith('Copa', 'EXPRESS', '2026-12-12');
  });

  it('express con otro finde elegido', async () => {
    const onConfirm = vi.fn();
    render(<CreateLeagueModal onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('radio', { name: 'Express' }));
    await userEvent.selectOptions(screen.getByLabelText('Fin de semana del torneo'), '2026-12-19');
    await userEvent.type(screen.getByLabelText('Nombre de la liga'), 'Copa{Enter}');

    expect(onConfirm).toHaveBeenCalledWith('Copa', 'EXPRESS', '2026-12-19');
  });
});
