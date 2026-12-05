import type { Classroom } from "./types";

export function meetingLabel(meeting: NonNullable<Classroom["meeting"]>) {
  const days = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return `${days[meeting.weekday]} · ${meeting.localTime}`;
}
