import { getMeetings } from "@/entities/meeting/server";

export async function GET() {
  const meetings = await getMeetings();
  return Response.json(meetings);
}
