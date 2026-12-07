import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import RivalActionModal from './RivalActionModal';
import type { DraftPick, Tier } from '../../api/pokemons';

const pick = { username: 'brock', pokemonName: 'onix', pokemonId: 95, round: 1 } as DraftPick;
const FULL = 'Tu equipo está lleno (10/10). Libera un Pokémon para hacer sitio.';

function renderModal(teamFull?: string | null) {
  render(
    <RivalActionModal pick={pick} responder="brock" stealPrice={100} myBalance={1000}
      tierByName={new Map<string, Tier>()} teamFull={teamFull}
      onChooseSteal={vi.fn()} onChooseTrade={vi.fn()} onClose={vi.fn()} />,
  );
}

describe('RivalActionModal', () => {
  it('con el equipo lleno no deja robar y dice por qué', () => {
    renderModal(FULL);

    expect(screen.getByRole('button', { name: /Robar/ })).toBeDisabled();
    expect(screen.getByText(FULL)).toBeInTheDocument();
  });

  it('con hueco y saldo deja robar', () => {
    renderModal(null);

    expect(screen.getByRole('button', { name: /Robar/ })).toBeEnabled();
  });
});
