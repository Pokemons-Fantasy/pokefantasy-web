import type { ScheduleResponse } from '../api/leagues';
import { seasonSummary } from './home';
import { expressMarketStatus, windowStatus } from './market';
import { isExpress, tournamentPhase } from './express';
import type { WindowStatus } from './market';
import { myResultText } from './schedule';

/** Lo que cuenta la card de resumen de Equipos (móvil): la jornada, tu partido y el mercado. */
export interface TeamsSummary {
  /** Jornada en juego; null con la temporada terminada. */
  roundNumber: number | null;
  /** "Tu partido: vs misty", "Descansas esta jornada", "Ya has jugado esta jornada" o "Temporada terminada". */
  headline: string;
  /** Rival del partido de la jornada en juego, para enlazar al calendario. */
  opponent: string | null;
  /** "Próximo: brock (jornada 4)" cuando tu próximo partido no es de la jornada en juego. */
  nextLine: string | null;
  /** Último partido jugado: "Ganaste a may 6–0". */
  last: string | null;
  steal: WindowStatus;
  swap: WindowStatus;
  /** Liga express: un solo mercado (robos, intercambios y banquillo) que cierra el domingo; sin él, las dos ventanas. */
  market?: WindowStatus;
}

export function teamsSummary(schedule: ScheduleResponse | null | undefined, username: string, now: Date): TeamsSummary | null {
  if (!schedule) return null;
  if (isExpress(schedule)) return expressSummary(schedule, username, now);
  const { current, next, resting, last } = seasonSummary(schedule, username);
  // Misma regla que la home: el partido es "tuyo" si cae en la jornada en juego
  const nextIsCurrent = !!current && !!next && next.roundNumber === current.roundNumber;

  let headline: string;
  if (!current) headline = 'Temporada terminada';
  else if (nextIsCurrent) headline = `Tu partido: vs ${next!.opponent}`;
  else headline = resting ? 'Descansas esta jornada' : 'Ya has jugado esta jornada';

  return {
    roundNumber: current?.roundNumber ?? null,
    headline,
    opponent: nextIsCurrent ? next!.opponent : null,
    nextLine: current && next && !nextIsCurrent ? `Próximo: ${next.opponent} (jornada ${next.roundNumber})` : null,
    last: last ? myResultText(last) : null,
    steal: windowStatus('steal', schedule, now),
    swap: windowStatus('swap', schedule, now),
  };
}

/** Liga express: sin jornadas en juego; cualquier partido pendiente se puede jugar ya, así que manda el próximo. */
function expressSummary(schedule: ScheduleResponse, username: string, now: Date): TeamsSummary {
  const { next, last } = seasonSummary(schedule, username);
  const finished = !!schedule.expressWeekend && tournamentPhase(schedule.expressWeekend, now) === 'finished';
  const opponent = !finished && next ? next.opponent : null;
  return {
    roundNumber: null,
    headline: finished ? 'Torneo terminado' : opponent ? `Tu partido: vs ${opponent}` : 'Has jugado todos tus partidos',
    opponent,
    nextLine: null,
    last: last ? myResultText(last) : null,
    steal: windowStatus('steal', schedule, now),
    swap: windowStatus('swap', schedule, now),
    market: expressMarketStatus(schedule, now),
  };
}
