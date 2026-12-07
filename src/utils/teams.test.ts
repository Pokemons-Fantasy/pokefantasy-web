import { describe, it, expect } from 'vitest';
import { deriveTeams, isPickLocked, teamFullFor, teamFullText } from './teams';
import type { DraftStatus, DraftPick } from '../api/pokemons';

function pick(username: string, pokemonId: number, pokemonName = `mon-${pokemonId}`): DraftPick {
  return { username, pokemonName, pokemonId, round: 1, pickedAt: '2026-01-01T00:00:00Z' };
}

function draft(turnOrder: string[], picks: DraftPick[]): DraftStatus {
  return {
    id: 'draft-1',
    status: 'COMPLETED',
    turnOrder,
    currentTurn: null,
    currentRound: 1,
    picks,
  };
}

describe('deriveTeams', () => {
  it('returns an empty array when there is no draft', () => {
    expect(deriveTeams(null)).toEqual([]);
    expect(deriveTeams(undefined)).toEqual([]);
  });

  it('creates one team per player in turnOrder, even with zero picks', () => {
    const teams = deriveTeams(draft(['ash', 'brock'], []));
    expect(teams).toEqual([
      { username: 'ash', picks: [] },
      { username: 'brock', picks: [] },
    ]);
  });

  it('assigns each pick to its owner based on draft.picks — the source of truth, not any other state', () => {
    const teams = deriveTeams(
      draft(['ash', 'brock'], [pick('brock', 7), pick('ash', 25), pick('ash', 1)])
    );

    const ash = teams.find((t) => t.username === 'ash')!;
    const brock = teams.find((t) => t.username === 'brock')!;
    expect(ash.picks.map((p) => p.pokemonId)).toEqual([1, 25]); // sorted by pokemonId
    expect(brock.picks.map((p) => p.pokemonId)).toEqual([7]);
  });

  it('reflects a steal/swap that changed ownership in draft.picks (not a separate team list)', () => {
    // ash originally had #25, but it was stolen — draft.picks now shows brock as owner.
    const teams = deriveTeams(draft(['ash', 'brock'], [pick('brock', 25)]));

    const ash = teams.find((t) => t.username === 'ash')!;
    const brock = teams.find((t) => t.username === 'brock')!;
    expect(ash.picks).toEqual([]);
    expect(brock.picks.map((p) => p.pokemonId)).toEqual([25]);
  });

  it('handles draft.picks being null/undefined defensively', () => {
    const d = draft(['ash'], []);
    // @ts-expect-error simulating a malformed API response
    d.picks = null;
    expect(deriveTeams(d)).toEqual([{ username: 'ash', picks: [] }]);
  });
});

describe('isPickLocked', () => {
  it('usa locked del back cuando viene', () => {
    expect(isPickLocked({ locked: true })).toBe(true);
    const future = new Date(Date.now() + 60_000).toISOString();
    expect(isPickLocked({ locked: false, lockedUntil: future })).toBe(false);
  });

  it('con el back viejo (sin locked) usa lockedUntil', () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(isPickLocked({ lockedUntil: future })).toBe(true);
    expect(isPickLocked({ lockedUntil: past })).toBe(false);
    expect(isPickLocked({ lockedUntil: null })).toBe(false);
    expect(isPickLocked({})).toBe(false);
  });
});

describe('teamFullText', () => {
  it('con hueco no hay texto', () => {
    expect(teamFullText(9, 10)).toBeNull();
  });

  it('lleno: tamaño y máximo, y qué hacer', () => {
    expect(teamFullText(10, 10)).toBe('Tu equipo está lleno (10/10). Libera un Pokémon para hacer sitio.');
  });

  it('por encima del máximo: el tamaño real', () => {
    expect(teamFullText(11, 10)).toContain('(11/10)');
  });
});

describe('teamFullFor', () => {
  it('sin los ajustes cargados no bloquea (el tope aún no se sabe)', () => {
    expect(teamFullFor(15, undefined)).toBeNull();
  });

  it('con el tope de la liga', () => {
    expect(teamFullFor(15, { maxTeamSize: 20 })).toBeNull();
    expect(teamFullFor(20, { maxTeamSize: 20 })).toContain('(20/20)');
  });

  it('sin maxTeamSize, o no positivo, usa 10 como el back', () => {
    expect(teamFullFor(10, {})).toContain('(10/10)');
    expect(teamFullFor(10, { maxTeamSize: 0 })).toContain('(10/10)');
    expect(teamFullFor(9, { maxTeamSize: null })).toBeNull();
  });
});
