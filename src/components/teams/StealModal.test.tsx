import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import StealModal from './StealModal';
import type { DraftPick, Tier } from '../../api/pokemons';

const pick = { username: 'brock', pokemonName: 'onix', pokemonId: 95, round: 1 } as DraftPick;
const FULL = 'Tu equipo está lleno (11/10). Libera un Pokémon para hacer sitio.';

function renderModal(teamFull?: string | null, myBalance = 1000) {
  render(
    <StealModal pick={pick} stealPrice={100} myBalance={myBalance} tierByName={new Map<string, Tier>()}
      stealing={false} teamFull={teamFull} onConfirm={vi.fn()} onClose={vi.fn()} />,
  );
}

describe('StealModal', () => {
  it('con el equipo lleno no deja confirmar el robo y dice por qué', () => {
    renderModal(FULL);

    expect(screen.getByRole('button', { name: /Robar →/ })).toBeDisabled();
    expect(screen.getByText(FULL)).toBeInTheDocument();
  });

  it('lleno y sin saldo: se ve el motivo del equipo lleno', () => {
    renderModal(FULL, 10);

    expect(screen.getByText(FULL)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Robar →/ })).toBeDisabled();
  });

  it('con hueco y saldo deja confirmar', () => {
    renderModal(null);

    expect(screen.getByRole('button', { name: /Robar →/ })).toBeEnabled();
  });
});
