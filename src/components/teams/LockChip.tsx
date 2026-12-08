import type { LockReason } from '../../utils/express';
import { formatTime } from '../../utils/dates';

function describe(reason: LockReason): { short: string; label: string } {
  switch (reason.kind) {
    case 'jornada':
      return { short: `J${reason.jornada}`, label: `Bloqueado hasta que termine la jornada ${reason.jornada}` };
    case 'protected': {
      const time = formatTime(reason.until);
      return { short: time, label: `En una alineación revelada: protegido hasta el resultado o las ${time}` };
    }
    case 'next-match':
      return { short: 'próx. partido', label: 'Bloqueado hasta que su dueño juegue su próximo partido' };
  }
}

/**
 * Candado de un Pokémon bloqueado con su motivo: "🔒 J3" (liga normal, hasta que termine la jornada), "🔒 14:30"
 * (express, protegido por una alineación revelada) o "🔒 próx. partido" (express, hasta que su dueño juegue).
 */
export default function LockChip({ reason }: { reason: LockReason | null }) {
  if (!reason) return null;
  const { short, label } = describe(reason);
  return (
    <span className="lock-chip" title={label}>
      <span aria-hidden="true">🔒 </span>{short}
      <span className="sr-only">{label}</span>
    </span>
  );
}
