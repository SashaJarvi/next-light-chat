import { QueryClient, defaultShouldDehydrateQuery, environmentManager } from "@tanstack/react-query";

/**
 * Creates a fresh QueryClient with defaults tuned for SSR + client hydration:
 * - `staleTime` avoids an instant client-side refetch of data that was just
 *   rendered on the server.
 * - `shouldDehydrateQuery` also dehydrates queries still `pending`, so an
 *   awaited server prefetch and a non-awaited (streamed) one both hydrate
 *   correctly.
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Returns the QueryClient for the current environment: a brand new instance
 * per request on the server (so requests never share cache), and a lazily
 * created singleton in the browser (so client state survives re-renders).
 */
export function getQueryClient() {
  if (environmentManager.isServer()) {
    return makeQueryClient();
  }

  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
