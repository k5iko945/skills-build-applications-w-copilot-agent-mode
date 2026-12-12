import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiResource } from './useApiResource.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
};

type ActivitiesResponse = { activities: Activity[] };
const loadActivities = () => getJson<ActivitiesResponse>('/api/activities');

export default function Activities() {
  const { data, loading, error } = useApiResource(loadActivities);
  const activities = data?.activities ?? [];
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loading={loading}
      error={error}
      isEmpty={data !== null && activities.length === 0}
      emptyText="No activities yet."
    >
      <ul>
        {activities.map((activity, index) => (
          <li key={activity._id ?? `${activity.type}-${activity.occurredAt ?? index}`}>
            {activity.type} — {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
