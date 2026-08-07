"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/shared/api/query-client";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  // NOTE: calling getQueryClient() here (not via useState) is intentional —
  // it returns a per-request instance on the server and a stable singleton
  // in the browser, so it never needs to be memoized in this component.
  const queryClient = getQueryClient();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
