import type { Ref } from 'react';
import type { JornadaDto, MatchDto } from '../../api/leagues';
import { formatDay } from '../../utils/dates';
import { myResult, myResultText, type JornadaState } from '../../utils/schedule';
import JornadaMatches from './JornadaMatches';

interface JornadaCardProps {
  jornada: JornadaDto;
  state: JornadaState;
  /** "Jornada 1 · Primera vuelta". */
  label: string;
  username: string | null;
  isAdmin: boolean;
  /** Etiqueta "Jornada actual" en la que está en juego (no en express, donde las jornadas no llevan orden). */
  showCurrentTag?: boolean;
  /** Solo para las jugadas, que van plegadas. */
  expanded: boolean;
  onToggle: () => void;
  onRecord: (match: MatchDto) => void;
  onEdit: (match: MatchDto) => void;
  onPlay: (match: MatchDto) => void;
  onLineup: (match: MatchDto) => void;
  onImport: (match: MatchDto) => void;
  /** Admin y jornada aplazable: abre "Mover jornadas". Sin él no hay botón. */
  onShift?: () => void;
  spriteByName: Map<string, string>;
  ref?: Ref<HTMLElement>;
}

/** "Aplazar desde aquí" (admin), en la cabecera de la jornada; también lo usa la vista móvil. */
export function ShiftButton({ roundNumber, onClick, className = 'jornada-shift' }: {
  roundNumber: number;
  onClick: () => void;
  /** Por defecto, el estilo de la cabecera de escritorio. */
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`btn-ghost ${className}`}
      aria-label={`Aplazar desde aquí: jornada ${roundNumber}`}
      onClick={onClick}
    >
      Aplazar desde aquí
    </button>
  );
}

/**
 * Una jornada del calendario. Las jugadas se pliegan en una fila con tu resultado; la actual se destaca;
 * las próximas se muestran desplegadas.
 */
export default function JornadaCard({
  jornada, state, label, username, isAdmin, showCurrentTag = true, expanded, onToggle, onRecord, onEdit, onPlay, onLineup, onImport, onShift,
  spriteByName, ref,
}: JornadaCardProps) {
  const n = jornada.roundNumber;
  const titleId = `jornada-${n}-title`;
  const matchesId = `jornada-${n}-matches`;
  const date = jornada.startDate && <span className="jornada-date">{formatDay(jornada.startDate)}</span>;

  const matches = (
    <JornadaMatches
      id={matchesId}
      matches={jornada.matches}
      jornada={jornada}
      username={username}
      isAdmin={isAdmin}
      onRecord={onRecord}
      onEdit={onEdit}
      onPlay={onPlay}
      onLineup={onLineup}
      onImport={onImport}
      spriteByName={spriteByName}
      emptyText="Sin partidos esta jornada."
    />
  );

  if (state === 'played') {
    const result = myResult(jornada, username);
    const summary = result ? myResultText(result) : `${jornada.matches.length} partidos`;
    return (
      <section ref={ref} className="jornada-card played" aria-labelledby={titleId}>
        <h2 className="jornada-heading">
          <button
            type="button"
            id={titleId}
            className="jornada-toggle"
            aria-expanded={expanded}
            aria-controls={matchesId}
            aria-label={[label, jornada.startDate && formatDay(jornada.startDate), summary].filter(Boolean).join(', ')}
            onClick={onToggle}
          >
            <span className={`jornada-chevron${expanded ? ' open' : ''}`} aria-hidden="true">▸</span>
            <span className="jornada-title">{label}</span>
            {date}
            <span className={`jornada-result ${result?.kind ?? ''}`}>{summary}</span>
          </button>
        </h2>
        {expanded && matches}
      </section>
    );
  }

  return (
    <section ref={ref} className={`jornada-card ${state}`} aria-labelledby={titleId}>
      <div className="jornada-header">
        <h2 id={titleId} className="jornada-heading jornada-title">{label}</h2>
        {state === 'current' && showCurrentTag && <span className="jornada-current-tag">Jornada actual</span>}
        {date}
        {onShift && <ShiftButton roundNumber={n} onClick={onShift} />}
      </div>
      {matches}
    </section>
  );
}
