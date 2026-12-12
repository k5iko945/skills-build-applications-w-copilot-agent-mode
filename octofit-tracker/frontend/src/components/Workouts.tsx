import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiResource } from './useApiResource.js';

type WorkoutSuggestion = {
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
};
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };
const userEmail = 'mona@example.com';
const loadSuggestions = () => getJson<WorkoutResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`);

export default function Workouts() {
  const { data, loading, error } = useApiResource(loadSuggestions);
  const suggestions = data?.suggestions ?? [];
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      isEmpty={data !== null && suggestions.length === 0}
      emptyText="No workout suggestions yet."
    >
      <ul>
        {suggestions.map((suggestion, index) => (
          <li key={`${suggestion.title}-${index}`}>
            <strong>{suggestion.title}</strong> — {suggestion.focus}, {suggestion.minutes} minutes ({suggestion.difficulty}): {suggestion.reason}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
