describe("WS_URL", () => {
  const originalValue = process.env.NEXT_PUBLIC_WS_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_WS_URL = originalValue;
    jest.resetModules();
  });

  async function loadWsUrl() {
    jest.resetModules();
    const { WS_URL } = await import("./env");
    return WS_URL;
  }

  it("uses NEXT_PUBLIC_WS_URL when set", async () => {
    process.env.NEXT_PUBLIC_WS_URL = "ws://example.test:9000";
    await expect(loadWsUrl()).resolves.toBe("ws://example.test:9000");
  });

  it("falls back to the local echo server when unset", async () => {
    delete process.env.NEXT_PUBLIC_WS_URL;
    await expect(loadWsUrl()).resolves.toBe("ws://localhost:8081");
  });

  it("falls back when the value is blank", async () => {
    process.env.NEXT_PUBLIC_WS_URL = "   ";
    await expect(loadWsUrl()).resolves.toBe("ws://localhost:8081");
  });
});
