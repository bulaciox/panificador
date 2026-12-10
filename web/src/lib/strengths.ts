import type { StrengthFeed } from "@/lib/api";
import { shiftIso, todayIso } from "@/lib/dates";

/** Racha de días seguidos con al menos un momento apuntado, contando desde hoy o ayer. */
export function strengthStreak(feed: StrengthFeed | undefined): number {
  if (!feed || feed.days.length === 0) return 0;

  const dates = new Set(feed.days.map((day) => day.date));

  // Con shiftIso, no con Date: toISOString pasa a UTC y desplazaría el día.
  let cursor = todayIso();

  // Si hoy aún no hay nada, la racha puede seguir viva desde ayer.
  if (!dates.has(cursor)) cursor = shiftIso(cursor, -1);

  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = shiftIso(cursor, -1);
  }

  return streak;
}
