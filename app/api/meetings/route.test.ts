/**
 * Route Handlers use the Web Response API, which the jsdom test environment
 * doesn't provide. Node's environment has it natively.
 * @jest-environment node
 */
import { meetingsResponseSchema } from "@/entities/meeting";
import { GET } from "./route";

describe("GET /api/meetings", () => {
  it("returns 200 with a JSON body that matches the meeting schema", async () => {
    const response = await GET();

    expect(response.status).toBe(200);

    const body = await response.json();
    const parsed = meetingsResponseSchema.parse(body);

    expect(parsed.length).toBeGreaterThanOrEqual(3);
    expect(parsed.length).toBeLessThanOrEqual(5);
  });

  it("returns unique meeting ids", async () => {
    const response = await GET();
    const body: Array<{ id: string }> = await response.json();

    const ids = body.map((meeting) => meeting.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
