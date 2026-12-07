import { useNow } from '../../hooks/useNow';
import { tournamentPhase, weekendLabel, type TournamentPhase } from '../../utils/express';

const PHASE_TEXT: Record<TournamentPhase, string> = {
  upcoming: 'Empieza el sábado a las 00:00. Ya puedes declarar alineaciones; se revelan desde el sábado.',
  playing: 'En juego: el mercado cierra el domingo a las 23:59 y los replays valen hasta el lunes a las 23:59.',
  finished: 'Torneo terminado.',
};

/** Cabecera del calendario de una liga express: el finde del torneo y en qué punto está. */
export default function ExpressBanner({ saturday }: { saturday: string }) {
  const phase = tournamentPhase(saturday, useNow());
  return (
    <div className="express-banner" role="status">
      <strong>Torneo express · {weekendLabel(saturday)}</strong>
      <span>{PHASE_TEXT[phase]}</span>
    </div>
  );
}
