import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const load = () => getJson<{ activities: Activity[] }>('/api/activities').then((response) => response.activities);
  return <CapabilityCard
    title="Activities"
    description="Track student activity minutes and points."
    load={load}
    emptyText="No activities"
    renderItem={(activity) => `${activity.type} - ${activity.minutes} minutes - ${activity.points} points`}
  />;
}
