import { createId } from "./create-id";

describe("createId", () => {
  it("returns a non-empty string", () => {
    expect(typeof createId()).toBe("string");
    expect(createId().length).toBeGreaterThan(0);
  });

  it("returns a different value on each call", () => {
    expect(createId()).not.toBe(createId());
  });
});
