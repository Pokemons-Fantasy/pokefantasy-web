import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getMyLeagues, createLeague } from '../api/leagues';
import CreateLeagueModal from '../components/CreateLeagueModal';
import PendingTradesBanner from '../components/PendingTradesBanner';
import { useToastStore } from '../store/toastStore';
import { extractErrorMessage } from '../utils/errorMessage';
import { SkeletonGrid } from '../components/SkeletonGrid';
import PageHeader from '../components/PageHeader';
import LeaguePhaseBadge from '../components/LeaguePhaseBadge';
import LeagueFormatBadge from '../components/LeagueFormatBadge';
import type { LeagueFormat } from '../api/leagues';

export default function LeaguesPage() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [showModal, setShowModal] = useState(false);

  const { data: leagues = [], isLoading } = useQuery({
    queryKey: ['my-leagues'],
    queryFn: getMyLeagues,
  });

  const { mutate: create } = useMutation({
    mutationFn: ({ name, format, expressWeekend }: { name: string; format: LeagueFormat; expressWeekend?: string }) =>
      createLeague(name, format, expressWeekend),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leagues'] });
      setShowModal(false);
    },
    onError: (err) => addToast('error', extractErrorMessage(err, 'Error al crear liga')),
  });

  return (
    <div className="page-wrapper">
      <PageHeader />

      <main className="page-content">
        <PendingTradesBanner />

        <div className="section-header">
          <div>
            <h1 className="page-title">Mis ligas</h1>
            <p className="page-subtitle">{leagues.length} {leagues.length === 1 ? 'liga' : 'ligas'}</p>
          </div>
          <button className="btn-primary" onClick={() => setShowModal(true)}>+ Crear liga</button>
        </div>

        {isLoading && <SkeletonGrid count={4} cardHeight="90px" />}

        {!isLoading && (
          <div className="cards-grid stagger">
            {leagues.map((league) => (
              <Link key={league.id} className="card" to={`/leagues/${league.id}`}>
                <h3>{league.name}</h3>
                <div className="league-card-meta">
                  <LeaguePhaseBadge draftStatus={league.draftStatus} />
                  <LeagueFormatBadge format={league.format} />
                  <p style={{ margin: 0 }}>
                    {league.memberCount} {league.memberCount === 1 ? 'jugador' : 'jugadores'}
                  </p>
                </div>
                <span className="card-cta">Entrar →</span>
              </Link>
            ))}
          </div>
        )}

        {!isLoading && leagues.length === 0 && (
          <div className="empty-state animate-in">
            <span className="empty-state-icon">🏆</span>
            <p style={{ color: 'var(--text-2)', fontWeight: 600 }}>Sin ligas todavía</p>
            <p>Crea una liga o pide a alguien que te añada.</p>
          </div>
        )}
      </main>

      {showModal && (
        <CreateLeagueModal
          onConfirm={(name, format, expressWeekend) => create({ name, format, expressWeekend })}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
