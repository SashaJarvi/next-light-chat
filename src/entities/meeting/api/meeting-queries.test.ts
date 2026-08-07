import { fetchMeetings } from "./meeting-queries";

const VALID_MEETING = {
  id: "1",
  title: "Design review",
  date: "2026-08-07T14:00:00.000Z",
  status: "scheduled",
};

function mockFetchResponse(response: Partial<Response> & { json: () => Promise<unknown> }) {
  global.fetch = jest.fn().mockResolvedValue(response) as unknown as typeof fetch;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("fetchMeetings", () => {
  it("returns parsed meetings on a successful response", async () => {
    mockFetchResponse({
      ok: true,
      status: 200,
      json: async () => [VALID_MEETING],
    });

    const meetings = await fetchMeetings();

    expect(meetings).toEqual([VALID_MEETING]);
    expect(fetch).toHaveBeenCalledWith("/api/meetings");
  });

  it("throws when the response is not ok", async () => {
    mockFetchResponse({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      json: async () => ({}),
    });

    await expect(fetchMeetings()).rejects.toThrow(/500/);
  });

  it("throws when the payload doesn't match the meeting schema", async () => {
    mockFetchResponse({
      ok: true,
      status: 200,
      json: async () => [{ id: "1", title: "Missing fields" }],
    });

    await expect(fetchMeetings()).rejects.toThrow();
  });
});
