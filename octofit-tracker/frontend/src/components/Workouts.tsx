import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string };

export default function Workouts() {
  const load = () => getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
    .then((response) => response.suggestions);
  return <CapabilityCard
    title="Workout suggestions"
    description="Recommend workouts from activity patterns."
    load={load}
    emptyText="No workout suggestions"
    renderItem={(workout) => `${workout.title}${workout.reason ? ` - ${workout.reason}` : ''}`}
  />;
}
