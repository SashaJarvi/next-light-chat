import { z } from "zod";

export const MEETING_STATUSES = ["scheduled", "in-progress", "completed", "cancelled"] as const;

export const meetingStatusSchema = z.enum(MEETING_STATUSES);

export type MeetingStatus = z.infer<typeof meetingStatusSchema>;

export const meetingSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** ISO 8601 date-time string, always formatted in UTC for SSR/CSR parity. */
  date: z.string().min(1),
  status: meetingStatusSchema,
});

export type Meeting = z.infer<typeof meetingSchema>;

export const meetingsResponseSchema = z.array(meetingSchema);
