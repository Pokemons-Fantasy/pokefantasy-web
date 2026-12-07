import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SwapModal from './SwapModal';
import type { LeagueSettings } from '../../api/leagues';
import type { BenchEntry, DraftPick, Tier } from '../../api/pokemons';

const settings = { priceTierS: 500, priceTierA: 300, priceTierB: 150, priceTierC: 50, priceTierD: 0 } as LeagueSettings;
const lapras = { pokemonName: 'lapras', pokemonId: 131, tier: 'A', price: 300 } as BenchEntry;
const pick = (pokemonName: string, locked = false) =>
  ({ username: 'ash', pokemonName, pokemonId: 1, round: 1, locked, lockedThroughJornada: locked ? 3 : null }) as DraftPick;
const tiers = new Map<string, Tier>([['rattata', 'D'], ['mew', 'S'], ['onix', 'B']]);

function renderModal(myPicks: DraftPick[], myBalance: number, onConfirm = vi.fn()) {
  render(
    <SwapModal benchEntry={lapras} myPicks={myPicks} myBalance={myBalance} tierByName={tiers}
      leagueSettings={settings} swapping={false} onConfirm={onConfirm} onClose={vi.fn()} />,
  );
  return onConfirm;
}

describe('SwapModal', () => {
  it('subir de tier: muestra lo que pagas y el saldo que te queda, y confirma', async () => {
    const onConfirm = renderModal([pick('rattata')], 400);

    await userEvent.click(screen.getByRole('button', { name: /rattata/i }));

    expect(screen.getByText(/pagas la diferencia de tier/)).toBeInTheDocument();
    expect(screen.getByText('−💰 300')).toBeInTheDocument();
    expect(screen.getByText(/Te quedan 💰 100/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar intercambio' }));
    expect(onConfirm).toHaveBeenCalledWith('rattata');
  });

  it('sin saldo para la diferencia: dice cuánto falta y no deja confirmar', async () => {
    renderModal([pick('rattata')], 100);

    await userEvent.click(screen.getByRole('button', { name: /rattata/i }));

    expect(screen.getByText(/Te faltan 200 monedas/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar intercambio' })).toBeDisabled();
  });

  it('bajar de tier no exige tener el precio del Pokémon de la banca', async () => {
    renderModal([pick('mew')], 0);

    await userEvent.click(screen.getByRole('button', { name: /mew/i }));

    expect(screen.getByText('+💰 200')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmar intercambio' })).toBeEnabled();
  });

  it('un Pokémon bloqueado no se puede entregar', async () => {
    renderModal([pick('onix', true)], 1000);
    expect(screen.getByTitle('Bloqueado hasta que termine la jornada 3')).toBeInTheDocument();

    const onix = screen.getByRole('button', { name: /onix/i });
    expect(onix).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(onix);
    expect(screen.getByRole('button', { name: 'Confirmar intercambio' })).toBeDisabled();
  });

  it('es un diálogo con nombre que atrapa el foco y se cierra con Escape', async () => {
    const onClose = vi.fn();
    render(
      <SwapModal benchEntry={lapras} myPicks={[pick('rattata')]} myBalance={400} tierByName={tiers}
        leagueSettings={settings} swapping={false} onConfirm={vi.fn()} onClose={onClose} />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Intercambio con el banquillo' });
    expect(dialog).toHaveFocus();

    for (let i = 0; i < 8; i++) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('mientras se hace el intercambio no se puede cerrar', async () => {
    const onClose = vi.fn();
    render(
      <SwapModal benchEntry={lapras} myPicks={[pick('rattata')]} myBalance={400} tierByName={tiers}
        leagueSettings={settings} swapping onConfirm={vi.fn()} onClose={onClose} />,
    );

    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('SwapModal: motivo del bloqueo', () => {
  it('usa lockReasonOf para el candado del que no se puede entregar', () => {
    render(
      <SwapModal benchEntry={lapras} myPicks={[pick('onix', true)]} myBalance={0} tierByName={tiers}
        leagueSettings={settings} swapping={false} onConfirm={vi.fn()} onClose={vi.fn()}
        lockReasonOf={() => ({ kind: 'next-match' })} />,
    );
    expect(screen.getByTitle('Bloqueado hasta que su dueño juegue su próximo partido')).toBeInTheDocument();
  });
});
