import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiResource } from './useApiResource.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };
const loadLeaderboard = () => getJson<LeaderboardResponse>('/api/leaderboard');

export default function Leaderboard() {
  const { data, loading, error } = useApiResource(loadLeaderboard);
  const entries = data?.leaderboard ?? [];
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loading={loading}
      error={error}
      isEmpty={data !== null && entries.length === 0}
      emptyText="No leaderboard rankings yet."
    >
      <ol>
        {entries.map((entry) => (
          <li key={`${entry.rank}-${entry.teamName}`}>
            Rank {entry.rank}: {entry.teamName} — {entry.totalPoints} points
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
