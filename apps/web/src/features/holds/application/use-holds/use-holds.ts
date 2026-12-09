"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fixtureApi, type Hold } from "../../../../platform/api/fixture-api/fixture-api";

export const holdKeys = { all: ["holds"] as const };

export function useHolds() {
  return useQuery({ queryKey: holdKeys.all, queryFn: fixtureApi.listHolds });
}

/**
 * Approve or dismiss a hold. Optimistic: the item leaves the queue at once, comes back if the server refuses,
 * and the lists are refetched when the request settles either way.
 */
export function useResolveHold(onResult: (message: string) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "dismiss" }) =>
      fixtureApi.resolveHold(id, decision),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: holdKeys.all });

      const previous = queryClient.getQueryData<Hold[]>(holdKeys.all);

      queryClient.setQueryData<Hold[]>(holdKeys.all, (holds) => holds?.filter((hold) => hold.id !== id));

      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(holdKeys.all, context?.previous);
      onResult("That did not go through. The comment is back in your queue.");
    },
    onSuccess: (_data, { decision }) =>
      onResult(decision === "approve" ? "Reply approved and sent." : "Dismissed. No action taken."),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: holdKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
  });
}
