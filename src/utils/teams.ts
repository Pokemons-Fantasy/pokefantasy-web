import type { DraftPick, DraftStatus } from '../api/pokemons';

export interface Team {
  username: string;
  picks: DraftPick[];
}

/**
 * Deriva los equipos a partir de draft.picks, nunca de otra fuente —
 * es la regla de negocio crítica documentada en CLAUDE.md (TeamsPage).
 */
export function deriveTeams(draft: DraftStatus | null | undefined): Team[] {
  if (!draft) return [];
  return draft.turnOrder.map((player) => ({
    username: player,
    picks: (draft.picks ?? [])
      .filter((p) => p.username === player)
      .sort((a, b) => a.pokemonId - b.pokemonId),
  }));
}

/**
 * Lo robado, tradeado o fichado de la banca queda bloqueado hasta que termine la jornada en la que entró.
 * `locked` lo calcula el back con el calendario; el back viejo no lo manda y se usa `lockedUntil`.
 */
/**
 * Por qué no se puede comprar ni robar con el equipo lleno (`size` >= `max`), o `null` si hay hueco. Solo explica la
 * regla: el back la valida con el mismo tope (`maxTeamSize`) y devuelve 409.
 */
export function teamFullText(size: number, max: number): string | null {
  return size >= max ? `Tu equipo está lleno (${size}/${max}). Libera un Pokémon para hacer sitio.` : null;
}

export function isPickLocked(pick: Pick<DraftPick, 'locked' | 'lockedUntil'>): boolean {
  if (pick.locked != null) return pick.locked;
  if (!pick.lockedUntil) return false;
  return new Date(pick.lockedUntil) > new Date();
}
