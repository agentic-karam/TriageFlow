"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fixtureApi, type KeywordRuleRow } from "../../../../platform/api/fixture-api/fixture-api";

const KEY = ["keyword-rules"] as const;

export function useKeywordRules() {
  return useQuery({ queryKey: KEY, queryFn: fixtureApi.listKeywordRules });
}

/** Optimistic: the switch moves at once and moves back if the server refuses. */
export function useToggleKeywordRule(onResult: (message: string) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => fixtureApi.setKeywordRuleEnabled(id, enabled),
    onMutate: async ({ id, enabled }) => {
      await queryClient.cancelQueries({ queryKey: KEY });

      const previous = queryClient.getQueryData<KeywordRuleRow[]>(KEY);

      queryClient.setQueryData<KeywordRuleRow[]>(KEY, (rules) =>
        rules?.map((rule) => (rule.id === id ? { ...rule, enabled } : rule)),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      onResult("That did not go through. The rule is unchanged.");
    },
    onSuccess: (_data, { enabled }) => onResult(enabled ? "Rule switched on." : "Rule switched off."),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

/** Optimistic: the new rule appears at once under a temporary id and is replaced by the saved one. */
export function useCreateKeywordRule(onResult: (message: string) => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: fixtureApi.createKeywordRule,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: KEY });

      const previous = queryClient.getQueryData<KeywordRuleRow[]>(KEY);
      const pending: KeywordRuleRow = {
        id: "pending",
        keywords: input.keywords,
        messages: [input.message],
        smartMatch: input.smartMatch,
        enabled: true,
        matchCount: 0,
        sentCount: 0,
      };

      queryClient.setQueryData<KeywordRuleRow[]>(KEY, (rules) => [...(rules ?? []), pending]);

      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      onResult("The rule was not saved. Nothing changed.");
    },
    onSuccess: (_data, input) => onResult(`Rule for “${input.keywords.join(", ")}” saved and switched on.`),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
