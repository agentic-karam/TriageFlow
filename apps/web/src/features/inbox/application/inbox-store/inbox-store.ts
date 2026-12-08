"use client";

import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { fixtureApi } from "../../../../platform/api/fixture-api/fixture-api";

export type InboxTab = "all" | "replied" | "hidden" | "hold" | "none";

/** Interface state only: which tab is open and which row is expanded. The comments themselves live in the query cache. */
export const useInboxStore = create<{
  tab: InboxTab;
  openId: string | null;
  setTab: (tab: InboxTab) => void;
  toggle: (id: string) => void;
}>((set) => ({
  tab: "all",
  openId: null,
  setTab: (tab) => set({ tab, openId: null }),
  toggle: (id) => set((state) => ({ openId: state.openId === id ? null : id })),
}));

export function useComments() {
  return useQuery({ queryKey: ["comments"], queryFn: fixtureApi.listComments });
}
