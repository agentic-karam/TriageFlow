import {
  Action,
  AutonomyPreset,
  HoldReason,
  HoldStatus,
  Label,
  Platform,
  ReplySource,
  ReplyStatus,
  Tier,
} from "@triageflow/contracts";
import { pgEnum } from "drizzle-orm/pg-core";

// Values come from the contracts, so a value exists in one place only (CLAUDE.md rule 6).
// Zod exposes `options` as an array; pgEnum wants a non-empty tuple. Every contract enum has at least one value.
const values = <T extends string>(options: readonly T[]) => options as unknown as [T, ...T[]];
export const platform = pgEnum("platform", values(Platform.options));
export const label = pgEnum("label", values(Label.options));
export const action = pgEnum("action", values(Action.options));
export const replySource = pgEnum("reply_source", values(ReplySource.options));
export const replyStatus = pgEnum("reply_status", values(ReplyStatus.options));
export const tier = pgEnum("tier", values(Tier.options));
export const holdReason = pgEnum("hold_reason", values(HoldReason.options));
export const holdStatus = pgEnum("hold_status", values(HoldStatus.options));
export const autonomyPreset = pgEnum("autonomy_preset", values(AutonomyPreset.options));
// shortcut: defined here only, move to contracts when the model registry gets its first reader (spec §9)
export const modelVersionStatus = pgEnum("model_version_status", ["candidate", "shadow", "production", "retired"]);
