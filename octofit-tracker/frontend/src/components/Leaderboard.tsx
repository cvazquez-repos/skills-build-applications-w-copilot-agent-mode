import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const load = () => getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard').then((response) => response.leaderboard);
  return <CapabilityCard
    title="Leaderboard"
    description="Compare team point totals."
    load={load}
    emptyText="No leaderboard scores"
    renderItem={(entry) => `#${entry.rank} ${entry.teamName} - ${entry.totalPoints} points`}
  />;
}
