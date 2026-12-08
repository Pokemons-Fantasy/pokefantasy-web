import { useState } from 'react';
import { upcomingWeekends, weekendLabel } from '../utils/express';

interface Props {
  id: string;
  /** Sábado elegido ("YYYY-MM-DD"). */
  value: string;
  onChange: (saturday: string) => void;
  disabled?: boolean;
}

/** Los próximos 8 findes; si el elegido ya no está entre ellos (p. ej. pasado), se muestra el primero. */
export default function ExpressWeekendSelect({ id, value, onChange, disabled }: Props) {
  const [weekends] = useState(() => upcomingWeekends(new Date()));
  const options = value && !weekends.includes(value) ? [value, ...weekends] : weekends;
  return (
    <select
      id={id}
      className="search-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    >
      {options.map((saturday) => <option key={saturday} value={saturday}>{weekendLabel(saturday)}</option>)}
    </select>
  );
}
