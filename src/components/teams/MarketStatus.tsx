import type { ScheduleResponse } from '../../api/leagues';
import { useNow } from '../../hooks/useNow';
import { expressMarketStatus, windowStatus, type MarketWindow } from '../../utils/market';
import { isExpress } from '../../utils/express';

const WINDOWS: { kind: MarketWindow; label: string }[] = [
  { kind: 'steal', label: 'Robos' },
  { kind: 'swap', label: 'Intercambios y banquillo' },
];

/**
 * Estado de las dos ventanas de mercado en una línea (en express, un solo chip "Mercado"). Se refresca cada minuto
 * por la cuenta atrás.
 */
export default function MarketStatus({ schedule }: { schedule: ScheduleResponse }) {
  const now = useNow();

  return (
    <div className="market-status" role="status" aria-label="Estado del mercado">
      {chips(schedule, now).map(({ key, label, open, text }) => {
        return (
          <div key={key} className={`market-chip ${open ? 'open' : 'closed'}`}>
            <span className="market-chip-dot" aria-hidden="true" />
            <strong>{label}</strong>
            <span>{text}</span>
          </div>
        );
      })}
    </div>
  );
}

function chips(schedule: ScheduleResponse, now: Date) {
  if (isExpress(schedule)) return [{ key: 'market', label: 'Mercado', ...expressMarketStatus(schedule, now) }];
  return WINDOWS.map(({ kind, label }) => ({ key: kind, label, ...windowStatus(kind, schedule, now) }));
}
