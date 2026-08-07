/**
 * Client-safe environment configuration.
 *
 * Only `NEXT_PUBLIC_*` variables are readable in the browser, so this module
 * must never read anything else. It is safe to import from both server and
 * client code.
 */

const DEFAULT_WS_URL = "ws://localhost:8081";

/** WebSocket endpoint for the live chat echo server. */
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL?.trim() || DEFAULT_WS_URL;
