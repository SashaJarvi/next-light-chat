// Locale and time zone are pinned explicitly (rather than left to the
// runtime default) so the server-rendered HTML and the client's hydration
// pass always format the same ISO string identically.
const LOCALE = "en-GB";
const TIME_ZONE = "UTC";

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

/** Formats an ISO date-time string deterministically, e.g. "07 Aug, 14:00". */
export function formatDateTime(isoDate: string): string {
  return dateTimeFormatter.format(new Date(isoDate));
}
