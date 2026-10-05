import { activityDetails, activityKindLabel, activitySubject } from "src/lib/activityFormat";
import type { Activity } from "src/types/moderation";

export function matchesActivity(activity: Activity, text: string): boolean {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    activity.moderators?.handle,
    activity.moderators?.display_name,
    activitySubject(activity),
    activityKindLabel(activity),
    ...activityDetails(activity),
  ]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
  return haystack.includes(query);
}

export function filterActivities(activities: Activity[], { text, user }: { text: string; user: string }): Activity[] {
  return activities.filter((a) => (!user || a.moderators?.handle === user) && matchesActivity(a, text));
}

export function activityUsers(activities: Activity[]): { handle: string; name: string }[] {
  const users = new Map<string, string>();
  for (const a of activities) {
    if (a.moderators && !users.has(a.moderators.handle)) users.set(a.moderators.handle, a.moderators.display_name);
  }
  return [...users.entries()].map(([handle, name]) => ({ handle, name }));
}
