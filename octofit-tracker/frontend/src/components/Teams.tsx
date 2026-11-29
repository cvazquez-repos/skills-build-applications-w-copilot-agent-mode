import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const load = () => getJson<{ teams: Team[] }>('/api/teams').then((response) => response.teams);
  return <CapabilityCard
    title="Teams"
    description="Manage teams and members."
    load={load}
    emptyText="No teams"
    renderItem={(team) => `${team.name} - ${team.members.length} members`}
  />;
}
