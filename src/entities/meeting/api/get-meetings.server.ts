import "server-only";
import type { Meeting } from "../model/types";

const MOCK_MEETINGS: Meeting[] = [
  {
    id: "1",
    title: "Design review: chat widget",
    date: "2026-08-07T14:00:00.000Z",
    status: "in-progress",
  },
  {
    id: "2",
    title: "Sprint planning",
    date: "2026-08-08T09:30:00.000Z",
    status: "scheduled",
  },
  {
    id: "3",
    title: "Customer onboarding call",
    date: "2026-08-06T16:00:00.000Z",
    status: "completed",
  },
  {
    id: "4",
    title: "Infra maintenance window",
    date: "2026-08-09T22:00:00.000Z",
    status: "cancelled",
  },
  {
    id: "5",
    title: "Support escalation sync",
    date: "2026-08-07T18:15:00.000Z",
    status: "scheduled",
  },
];

// Simulated latency so the client's "fetching" state (spinner, disabled
// button) is actually observable when the Update button is clicked.
const SIMULATED_LATENCY_MS = 200;

/** Single source of meeting data, shared by the API route and the RSC prefetch. */
export async function getMeetings(): Promise<Meeting[]> {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS));
  return MOCK_MEETINGS;
}
