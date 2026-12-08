import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateLeagueFormat, type LeagueDetail, type LeagueFormat, type ScheduleResponse } from '../../api/leagues';
import { upcomingWeekends, weekendLabel } from '../../utils/express';
import { extractErrorMessage } from '../../utils/errorMessage';
import { useToastStore } from '../../store/toastStore';
import ExpressWeekendSelect from '../ExpressWeekendSelect';
import ConfirmDialog from '../ConfirmDialog';

interface Props {
  leagueId: string;
  league: LeagueDetail;
  isAdmin: boolean;
  draftInProgress: boolean;
  /** Calendario: existe desde que termina el draft (null si no hay; undefined mientras carga). */
  schedule: ScheduleResponse | null | undefined;
  /** El calendario existe (draft completado) pero aún no ha llegado: sin él no se sabe si mover el finde borra alineaciones. */
  scheduleLoading?: boolean;
}

/**
 * Formato de la liga (normal o express) y fin de semana del torneo express, con su propio guardado: no entra en la
 * barra de cambios de los ajustes. Lo que se deshabilita aquí solo refleja las reglas del back, que es quien valida.
 * El padre la remonta (`key`) cuando cambia lo guardado, para partir de los valores nuevos.
 */
export default function FormatSection({ leagueId, league, isAdmin, draftInProgress, schedule, scheduleLoading = false }: Props) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const savedFormat: LeagueFormat = league.format ?? 'STANDARD';
  const savedWeekend = league.expressWeekend ?? undefined;
  const [format, setFormat] = useState<LeagueFormat>(savedFormat);
  const [weekend, setWeekend] = useState(() => savedWeekend ?? upcomingWeekends(new Date())[0]);
  const [confirming, setConfirming] = useState(false);

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () => updateLeagueFormat(leagueId, format, format === 'EXPRESS' ? weekend : undefined),
    onSuccess: () => {
      setConfirming(false);
      addToast('success', 'Formato guardado');
      queryClient.invalidateQueries({ queryKey: ['league-detail', leagueId] });
      queryClient.invalidateQueries({ queryKey: ['my-leagues'] });
      queryClient.invalidateQueries({ queryKey: ['schedule', leagueId] });
    },
    onError: (err) => {
      setConfirming(false);
      addToast('error', extractErrorMessage(err, 'Error al guardar el formato'));
    },
  });

  if (!isAdmin) {
    return (
      <section className="config-section" aria-labelledby="config-format">
        <h2 id="config-format" className="config-section-title">Formato</h2>
        <p className="config-readonly">
          {savedFormat === 'EXPRESS'
            ? `Express${savedWeekend ? ` · ${weekendLabel(savedWeekend)}` : ''}`
            : 'Normal'}
        </p>
      </section>
    );
  }

  const hasSchedule = !!schedule;
  const formatLocked = hasSchedule || draftInProgress || scheduleLoading;
  const formatHint = hasSchedule
    ? 'El formato solo se puede cambiar hasta que termine el draft.'
    : draftInProgress ? 'Con el draft en curso solo se puede mover el fin de semana.' : null;
  const hasResults = !!schedule?.jornadas.some((j) => j.matches.some((m) => m.status === 'COMPLETED'));
  const moved = format === 'EXPRESS' && weekend !== savedWeekend;
  const changed = format !== savedFormat || moved;

  const submit = () => {
    if (hasSchedule && moved) setConfirming(true);
    else save();
  };

  return (
    <section className="config-section" aria-labelledby="config-format">
      <h2 id="config-format" className="config-section-title">Formato</h2>

      <fieldset className="config-field config-fieldset" aria-describedby={formatHint ? 'format-hint' : undefined}>
        <legend className="config-label">Formato de la liga</legend>
        <label className="format-option">
          <input type="radio" name="league-format" checked={format === 'STANDARD'}
            onChange={() => setFormat('STANDARD')} disabled={formatLocked || saving} />
          Normal
        </label>
        <label className="format-option">
          <input type="radio" name="league-format" checked={format === 'EXPRESS'}
            onChange={() => setFormat('EXPRESS')} disabled={formatLocked || saving} />
          Express
        </label>
        <span id="format-hint" className="config-hint">
          {formatHint ?? 'Express: todo el torneo se juega en un fin de semana, a una vuelta.'}
        </span>
      </fieldset>

      {format === 'EXPRESS' && (
        <div className="config-field">
          <label className="config-label" htmlFor="express-weekend">Fin de semana del torneo</label>
          <ExpressWeekendSelect id="express-weekend" value={weekend} onChange={setWeekend}
            disabled={hasResults || saving} />
          {hasResults && <span className="config-hint">Con resultados ya no se puede mover el torneo.</span>}
        </div>
      )}

      <div>
        <button type="button" className="btn-primary" disabled={!changed || saving || scheduleLoading} onClick={submit}>
          {saving ? 'Guardando...' : 'Guardar formato'}
        </button>
      </div>

      {confirming && (
        <ConfirmDialog
          title="¿Mover el torneo?"
          message="Se borran las alineaciones ya declaradas y se avisa a todos los jugadores."
          confirmLabel="Mover el torneo"
          pendingLabel="Moviendo..."
          pending={saving}
          danger
          onConfirm={() => save()}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  );
}
