import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiResource } from './useApiResource.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };
type TeamsResponse = { teams: Team[] };
const loadTeams = () => getJson<TeamsResponse>('/api/teams');

export default function Teams() {
  const { data, loading, error } = useApiResource(loadTeams);
  const teams = data?.teams ?? [];
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loading={loading}
      error={error}
      isEmpty={data !== null && teams.length === 0}
      emptyText="No teams yet."
    >
      <ul>
        {teams.map((team, index) => (
          <li key={team._id ?? `${team.name}-${index}`}>
            {team.name}{team.mascot ? ` — ${team.mascot}` : ''} ({team.members.length} members)
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
