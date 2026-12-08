import type { LeagueFormat } from '../api/leagues';

/** "Express" junto a la fase de una liga express; nada en una liga normal. */
export default function LeagueFormatBadge({ format }: { format?: LeagueFormat }) {
  if (format !== 'EXPRESS') return null;
  return <span className="badge badge-express">Express</span>;
}
