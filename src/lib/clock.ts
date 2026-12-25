import type { RoomFocus } from "@/lib/story";

const DAYS = ["Friday", "Saturday", "Sunday"] as const;

/** Story time at each whole stage, in hours from Friday 0:00. */
const STAGE_HOURS = [21, 22.5, 44, 51, 52.5, 54] as const;

/** Hours added per member in the team scene. */
const HOURS_PER_MEMBER = 0.75;

/** The fixed time on the street, between the team and the first build: Saturday 2:15 am. */
const STREET_HOURS = 26.25;

/** Story time in hours from Friday 0:00. 21 is Friday 9 pm, 54 is Sunday 6 am. */
export function clockHours(s: number, room: RoomFocus): number {
  if (s > 0.7 && s < 1.02) {
    const member = room.who + (room.focus > 0.5 ? 1 : 0);
    return STAGE_HOURS[1] + member * HOURS_PER_MEMBER;
  }
  if (s >= 1.02 && s < 1.9) return STREET_HOURS;
  const u = Math.min(4, Math.floor(s));
  return STAGE_HOURS[u] + (STAGE_HOURS[u + 1] - STAGE_HOURS[u]) * (s - u);
}

/** `label`: "Friday 9:00 pm" for the header. `face`: "9:00" for the desk clock (the canvas, from NJ-7). */
export function formatClock(hours: number): { label: string; face: string } {
  const quarter = Math.floor(hours * 4 + 0.01) / 4;
  const hour = Math.floor(quarter % 24);
  const minutes = Math.round((quarter % 1) * 60);
  const face = `${hour % 12 || 12}:${String(minutes).padStart(2, "0")}`;
  const day = DAYS[Math.min(2, Math.floor(quarter / 24))];
  return { label: `${day} ${face} ${hour < 12 ? "am" : "pm"}`, face };
}
