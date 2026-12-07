import { useId } from 'react';
import type { DraftPick, Tier } from '../../api/pokemons';
import TierBadge from '../TierBadge';
import { spriteUrl } from '../../utils/sprites';
import { coinsLabel } from '../../utils/coins';
import Modal from '../Modal';

interface StealModalProps {
  pick: DraftPick;
  stealPrice: number;
  myBalance: number;
  tierByName: Map<string, Tier | null | undefined>;
  stealing: boolean;
  /** Motivo por el que tu equipo no admite más Pokémon (`teamFullText`); sin él, se puede robar si llega el saldo. */
  teamFull?: string | null;
  onConfirm: () => void;
  onClose: () => void;
  onBack?: () => void;
}

export default function StealModal({
  pick, stealPrice, myBalance, tierByName, stealing, teamFull = null, onConfirm, onClose, onBack,
}: StealModalProps) {
  const titleId = useId();
  const tier = tierByName.get(pick.pokemonName);
  const canAfford = myBalance >= stealPrice;
  const canSteal = canAfford && !teamFull;

  return (
    <Modal labelledBy={titleId} onClose={onClose} canClose={!stealing} style={{ maxWidth: 440 }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 id={titleId} style={{ fontSize: '1.15rem' }}>Robar Pokémon</h2>
        <button
          type="button"
          className="btn-ghost"
          style={{ padding: '0.2rem 0.55rem', fontSize: '1rem', lineHeight: 1 }}
          onClick={onClose}
          disabled={stealing}
          aria-label="Cerrar"
        >
          ✕
        </button>
      </div>

      {/* Pokemon info */}
      <div style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '1rem 1.25rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
      }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <img
            src={spriteUrl(pick.pokemonId)}
            alt={pick.pokemonName}
            style={{ width: 72, height: 72, imageRendering: 'pixelated', display: 'block' }}
          />
          <TierBadge tier={tier} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', textTransform: 'capitalize', marginBottom: '0.3rem' }}>
            {pick.pokemonName}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-3)', marginBottom: '0.5rem' }}>
            De: <strong>{pick.username}</strong>
          </div>
          <span className="coin-badge coin-badge-lg">💰 {stealPrice}</span>
        </div>
      </div>

      {/* Balance + rival gets */}
      <div style={{
        background: canSteal ? 'var(--success-bg)' : 'var(--danger-bg)',
        border: `1px solid ${canSteal ? 'var(--success-border)' : 'var(--danger-border)'}`,
        borderRadius: 10,
        padding: '0.75rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-2)' }}>Tu saldo</span>
          <span className="coin-badge" style={!canAfford ? {
            background: 'rgba(107,114,128,0.15)',
            borderColor: 'rgba(107,114,128,0.25)',
            color: 'var(--text-3)',
          } : {}}>
            💰 {myBalance}
          </span>
        </div>
        {canSteal && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>
              ⚠️ {pick.username} recibirá
            </span>
            <span className="coin-badge" style={{ background: 'var(--accent-dim)' }}>
              💰 {stealPrice}
            </span>
          </div>
        )}
        {!canSteal && (
          <span style={{ fontSize: '0.8rem', color: 'var(--danger)', fontWeight: 600 }}>
            {teamFull ?? `Te faltan ${coinsLabel(stealPrice - myBalance)}`}
          </span>
        )}
      </div>

      <div className="modal-actions">
        {onBack ? (
          <button className="btn-ghost" onClick={onBack} disabled={stealing}>
            ← Volver
          </button>
        ) : (
          <button className="btn-ghost" onClick={onClose} disabled={stealing}>
            Cancelar
          </button>
        )}
        <button
          className="btn-primary"
          disabled={!canSteal || stealing}
          onClick={onConfirm}
          style={canSteal ? { background: 'rgba(239,68,68,0.85)' } : undefined}
        >
          {stealing ? 'Robando…' : `Robar → 💰 ${stealPrice}`}
        </button>
      </div>
    </Modal>
  );
}
