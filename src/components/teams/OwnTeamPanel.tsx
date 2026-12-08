import type { DraftPick, Tier } from '../../api/pokemons';
import type { Team } from '../../utils/teams';
import OwnTeamGrid from './OwnTeamGrid';
import type { LockReason } from '../../utils/express';
import CoinBadge from './CoinBadge';
import TeamSize from './TeamSize';
import UserAvatar from '../avatar/UserAvatar';

interface OwnTeamPanelProps {
  team: Team;
  maxTeamSize: number;
  myCoins: number | undefined;
  isDraftCompleted: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  copied: boolean;
  onExportShowdown: () => void;
  tierByName: Map<string, Tier | null | undefined>;
  stealWindowOpen: boolean;
  swapWindowClosed: boolean;
  effectiveStealPrice: (pick: DraftPick) => number;
  onRaisePrice: (pick: DraftPick) => void;
  onRelease: (pick: DraftPick) => void;
  onInfo: (pick: DraftPick) => void;
  lockReasonOf?: (pick: DraftPick) => LockReason | null;
}

export default function OwnTeamPanel({
  team, maxTeamSize, myCoins, isDraftCompleted, collapsed, onToggleCollapse, copied, onExportShowdown,
  tierByName, stealWindowOpen, swapWindowClosed, effectiveStealPrice, onRaisePrice, onRelease, onInfo, lockReasonOf,
}: OwnTeamPanelProps) {
  // Cada minuto: baja el tiempo de bloqueo y se desbloquea sin recargar
  return (
    <div className="own-team-panel">
      <div className="own-team-panel-header">
        <div className="own-team-header-info">
          <UserAvatar username={team.username} />
          <span style={{ fontWeight: 600, fontSize: '1rem' }}>Tu equipo</span>
          <span style={{ color: 'var(--text-3)', fontSize: '0.85rem' }}>
            <TeamSize size={team.picks.length} max={maxTeamSize} />
          </span>
          <span className="badge badge-green">Tú</span>
          {myCoins !== undefined && <CoinBadge coins={myCoins} />}
        </div>
        <div className="own-team-header-actions">
          {isDraftCompleted && team.picks.length > 0 && (
            <button
              className="btn-ghost"
              style={{ fontSize: '0.78rem', padding: '0.2rem 0.55rem' }}
              onClick={onExportShowdown}
              title="Copiar equipo en formato Pokémon Showdown"
            >
              {copied ? '✓ Copiado' : '📋 Showdown'}
            </button>
          )}
          <button
            className="btn-ghost own-team-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Desplegar' : 'Plegar'}
            aria-label={collapsed ? 'Desplegar tu equipo' : 'Plegar tu equipo'}
          >
            {collapsed ? '▶' : '▼'}
          </button>
        </div>
      </div>
      {!collapsed && (
        <div className="own-team-panel-grid">
          <OwnTeamGrid
            team={team}
            tierByName={tierByName}
            isDraftCompleted={isDraftCompleted}
            stealWindowOpen={stealWindowOpen}
            swapWindowClosed={swapWindowClosed}
            effectiveStealPrice={effectiveStealPrice}
            onRaisePrice={onRaisePrice}
            onRelease={onRelease}
            onInfo={onInfo}
            lockReasonOf={lockReasonOf}
          />
        </div>
      )}
    </div>
  );
}
