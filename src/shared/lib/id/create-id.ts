/** Generates a unique id, used to correlate an optimistic chat message with its echo. */
export function createId(): string {
  return crypto.randomUUID();
}
