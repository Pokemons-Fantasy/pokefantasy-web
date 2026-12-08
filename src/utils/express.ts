import type { LeagueFormat, ScheduleResponse } from '../api/leagues';
import type { DraftPick } from '../api/pokemons';
import { formatDate, parseLocalDate } from './dates';
import { isPickLocked } from './teams';

/**
 * Liga express: un torneo en un fin de semana (sábado 00:00 a domingo 23:59). Todo lo que decide si algo se puede
 * hacer (mercado, bloqueos, alineación) lo calcula el back; aquí solo hay textos y fechas para pintarlo, en hora
 * local como el resto de `utils/dates.ts`.
 */

export function isExpress(x: { format?: LeagueFormat } | null | undefined): boolean {
  return x?.format === 'EXPRESS';
}

/** "YYYY-MM-DD" de una fecha local. */
function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/**
 * Sábados de los próximos `count` findes. El primero es el del finde en curso si `now` es sábado o domingo (el back
 * lo acepta hasta el domingo); si no, el próximo sábado.
 */
export function upcomingWeekends(now: Date, count = 8): string[] {
  const day = now.getDay(); // 0 domingo … 6 sábado
  const offset = day === 6 ? 0 : day === 0 ? -1 : 6 - day;
  const first = addDays(now, offset);
  return Array.from({ length: count }, (_, i) => isoDay(addDays(first, i * 7)));
}

/** "sáb 12 y dom 13 dic"; si cambia de mes, "sáb 31 oct y dom 1 nov". */
export function weekendLabel(saturday: string): string {
  const sat = parseLocalDate(saturday);
  const [satDay, satNum, satMonth] = formatDate(sat).split(' ');
  const sun = formatDate(addDays(sat, 1));
  return sun.endsWith(` ${satMonth}`) ? `${satDay} ${satNum} y ${sun}` : `${satDay} ${satNum} ${satMonth} y ${sun}`;
}

export type TournamentPhase = 'upcoming' | 'playing' | 'finished';

/** Antes del sábado 00:00, en juego hasta el lunes 00:00, terminado después. */
export function tournamentPhase(saturday: string, now: Date): TournamentPhase {
  const start = parseLocalDate(saturday);
  if (now < start) return 'upcoming';
  return now < addDays(start, 2) ? 'playing' : 'finished';
}

/** Domingo 23:59 del finde: cierre del mercado y de las alineaciones. */
export function weekendLastMinute(saturday: string): Date {
  const sunday = addDays(parseLocalDate(saturday), 1);
  return new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate(), 23, 59);
}

export type LockReason =
  | { kind: 'jornada'; jornada: number }
  | { kind: 'protected'; until: Date }
  | { kind: 'next-match' };

/** Motivo por defecto (liga normal): la jornada hasta la que dura el bloqueo, si el back la manda. */
export function jornadaLock(pick: Pick<DraftPick, 'lockedThroughJornada'>): LockReason | null {
  return pick.lockedThroughJornada != null ? { kind: 'jornada', jornada: pick.lockedThroughJornada } : null;
}

/**
 * Por qué está bloqueado `pick` (que esté bloqueado lo dice el back con `locked`). Como el 409 del back: primero la
 * protección de una alineación revelada de su dueño; después, la jornada (liga normal) o su próximo partido (express).
 */
export function lockReason(
  pick: DraftPick,
  schedule: ScheduleResponse | null | undefined,
  now: Date,
): LockReason | null {
  if (!isPickLocked(pick)) return null;
  const name = pick.pokemonName.toLowerCase();
  let until: Date | null = null;
  for (const match of schedule?.jornadas.flatMap((j) => j.matches) ?? []) {
    if (!match.protectedUntil) continue;
    const lineup = pick.username === match.player1 ? match.player1Lineup
      : pick.username === match.player2 ? match.player2Lineup : null;
    if (!lineup?.pokemonNames.some((n) => n.toLowerCase() === name)) continue;
    const end = new Date(match.protectedUntil);
    if (end > now && (!until || end > until)) until = end;
  }
  if (until) return { kind: 'protected', until };
  return jornadaLock(pick) ?? (isExpress(schedule) ? { kind: 'next-match' } : null);
}
