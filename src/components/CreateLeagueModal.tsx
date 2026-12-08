import { useId, useRef, useState } from 'react';
import type { LeagueFormat } from '../api/leagues';
import { upcomingWeekends } from '../utils/express';
import Modal from './Modal';
import ExpressWeekendSelect from './ExpressWeekendSelect';

interface Props {
  onConfirm: (name: string, format: LeagueFormat, expressWeekend?: string) => void;
  onClose: () => void;
}

export default function CreateLeagueModal({ onConfirm, onClose }: Props) {
  const titleId = useId();
  const formatId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [format, setFormat] = useState<LeagueFormat>('STANDARD');
  const [weekend, setWeekend] = useState(() => upcomingWeekends(new Date())[0]);

  const confirm = () => {
    if (!name.trim()) return;
    onConfirm(name.trim(), format, format === 'EXPRESS' ? weekend : undefined);
  };

  return (
    <Modal labelledBy={titleId} onClose={onClose} initialFocusRef={inputRef}>
      <h2 id={titleId}>Crear liga</h2>
      <input
        ref={inputRef}
        className="search-input"
        type="text"
        placeholder="Nombre de la liga"
        aria-label="Nombre de la liga"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') confirm(); }}
      />

      <fieldset className="config-field config-fieldset format-choice">
        <legend className="config-label">Formato</legend>
        <label className="format-option">
          <input
            type="radio"
            name={`${formatId}-format`}
            checked={format === 'STANDARD'}
            onChange={() => setFormat('STANDARD')}
          />
          Normal
        </label>
        <label className="format-option">
          <input
            type="radio"
            name={`${formatId}-format`}
            checked={format === 'EXPRESS'}
            onChange={() => setFormat('EXPRESS')}
            aria-describedby={`${formatId}-express-hint`}
          />
          Express
        </label>
        <p id={`${formatId}-express-hint`} className="config-hint">
          Todo el torneo se juega en un fin de semana, a una vuelta.
        </p>
      </fieldset>

      {format === 'EXPRESS' && (
        <div className="config-field format-choice">
          <label className="config-label" htmlFor={`${formatId}-weekend`}>Fin de semana del torneo</label>
          <ExpressWeekendSelect id={`${formatId}-weekend`} value={weekend} onChange={setWeekend} />
        </div>
      )}

      <div className="modal-actions" style={{ marginTop: '1rem' }}>
        <button className="btn-secondary" onClick={onClose}>Cancelar</button>
        <button className="btn-primary" disabled={!name.trim()} onClick={confirm}>
          Crear
        </button>
      </div>
    </Modal>
  );
}
