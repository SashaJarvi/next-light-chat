import { meetingsResponseSchema, type Meeting } from "../model/types";

export const meetingsQueryKey = ["meetings"] as const;

/** Browser-side fetch used by TanStack Query; matches the RSC prefetch's query key. */
export async function fetchMeetings(): Promise<Meeting[]> {
  const response = await fetch("/api/meetings");

  if (!response.ok) {
    throw new Error(`Failed to load meetings: ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  return meetingsResponseSchema.parse(payload);
}
