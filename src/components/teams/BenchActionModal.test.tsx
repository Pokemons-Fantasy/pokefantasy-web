import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import BenchActionModal from './BenchActionModal';
import type { BenchEntry, DraftPick, Tier } from '../../api/pokemons';

const lapras = { pokemonName: 'lapras', pokemonId: 131, tier: 'A', price: 300 } as BenchEntry;
const mine = [{ username: 'ash', pokemonName: 'rattata', pokemonId: 19, round: 1 } as DraftPick];
const FULL = 'Tu equipo está lleno (10/10). Libera un Pokémon para hacer sitio.';

function renderModal(teamFull?: string | null) {
  render(
    <BenchActionModal benchEntry={lapras} myPicks={mine} myBalance={1000} tierByName={new Map<string, Tier>()}
      buying={false} teamFull={teamFull} onChooseSwap={vi.fn()} onBuyConfirm={vi.fn()} onClose={vi.fn()} />,
  );
}

describe('BenchActionModal', () => {
  it('con el equipo lleno no deja comprar, dice por qué y deja intercambiar', () => {
    renderModal(FULL);

    expect(screen.getByRole('button', { name: /Comprar/ })).toBeDisabled();
    expect(screen.getByText(FULL)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Intercambiar/ })).toBeEnabled();
  });

  it('con hueco y saldo deja comprar', () => {
    renderModal(null);

    expect(screen.getByRole('button', { name: /Comprar/ })).toBeEnabled();
  });
});
