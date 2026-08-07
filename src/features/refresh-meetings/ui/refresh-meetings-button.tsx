"use client";

import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { meetingsQueryKey } from "@/entities/meeting";
import { Button } from "@/shared/ui/button";

/**
 * Refetches the meetings list without a page reload. Reads pending state
 * from TanStack Query directly (via the shared query key) instead of
 * receiving it as a prop, so it stays decoupled from whichever widget
 * renders the list.
 */
export function RefreshMeetingsButton() {
  const queryClient = useQueryClient();
  const isFetching = useIsFetching({ queryKey: meetingsQueryKey }) > 0;

  return (
    <Button
      type="button"
      variant="secondary"
      isLoading={isFetching}
      onClick={() => {
        void queryClient.refetchQueries({ queryKey: meetingsQueryKey });
      }}
    >
      Update
    </Button>
  );
}
