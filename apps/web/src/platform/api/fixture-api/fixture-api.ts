import { KeywordRule } from "@triageflow/contracts";

// shortcut: an in-memory stand-in for the REST API with invented sample data, replace with the real client when
// the API exposes these resources. The dashboard shows a "Sample data" tag while this is in use.
export type Outcome = "replied" | "hidden" | "hold" | "none";

export type CommentRow = {
  id: string;
  author: string;
  text: string;
  post: string;
  minutesAgo: number;
  outcome: Outcome;
  label: string;
  tier: "rules" | "keyword" | "classifier" | "llm";
  confidence: number;
  reply?: string;
};

export type Hold = {
  id: string;
  author: string;
  text: string;
  post: string;
  reason: string;
  suggestedReply?: string;
  minutesAgo: number;
};

export type KeywordRuleRow = Pick<KeywordRule, "id" | "keywords" | "messages" | "smartMatch" | "enabled"> & {
  matchCount: number;
  sentCount: number;
};

const COMMENTS: CommentRow[] = [
  {
    id: "c1",
    author: "maya.codes",
    text: "What camera did you use for this?",
    post: "Studio tour",
    minutesAgo: 1,
    outcome: "replied",
    label: "question",
    tier: "classifier",
    confidence: 0.96,
    reply: "A Sony FX30 with the 18-50 lens. Full gear list is in the description!",
  },
  {
    id: "c2",
    author: "tomasz_k",
    text: "link please 🙏",
    post: "Free preset pack",
    minutesAgo: 2,
    outcome: "replied",
    label: "question",
    tier: "keyword",
    confidence: 0.98,
    reply: "Here you go: https://shop.example.com/presets",
  },
  {
    id: "c3",
    author: "promo_8841",
    text: "Earn $500 a day from home, details at bit.ly/3fake",
    post: "Studio tour",
    minutesAgo: 3,
    outcome: "hidden",
    label: "spam",
    tier: "rules",
    confidence: 1,
  },
  {
    id: "c4",
    author: "june.films",
    text: "This is the best tutorial I've seen all year, thank you!",
    post: "Colour grading in 10 minutes",
    minutesAgo: 5,
    outcome: "replied",
    label: "praise",
    tier: "classifier",
    confidence: 0.99,
    reply: "That means a lot, thank you June!",
  },
  {
    id: "c5",
    author: "dev.arjun",
    text: "first",
    post: "Free preset pack",
    minutesAgo: 6,
    outcome: "none",
    label: "neutral",
    tier: "classifier",
    confidence: 0.94,
  },
  {
    id: "c6",
    author: "x_user_2231",
    text: "this is garbage and so are you",
    post: "Colour grading in 10 minutes",
    minutesAgo: 8,
    outcome: "hidden",
    label: "toxic",
    tier: "classifier",
    confidence: 0.97,
  },
  {
    id: "c7",
    author: "lena.b",
    text: "The audio was a bit quiet in the second half",
    post: "Studio tour",
    minutesAgo: 11,
    outcome: "replied",
    label: "feedback",
    tier: "llm",
    confidence: 0.88,
    reply: "Good catch, thanks Lena. I'll level it better next time.",
  },
  {
    id: "c8",
    author: "sam.w",
    text: "🔥🔥🔥",
    post: "Free preset pack",
    minutesAgo: 12,
    outcome: "none",
    label: "neutral",
    tier: "rules",
    confidence: 1,
  },
  {
    id: "c9",
    author: "noor.h",
    text: "my dad was just diagnosed and this video helped me through a hard week",
    post: "Colour grading in 10 minutes",
    minutesAgo: 14,
    outcome: "hold",
    label: "sensitive",
    tier: "classifier",
    confidence: 0.97,
  },
  {
    id: "c10",
    author: "kai_edit",
    text: "do you offer refunds on the course?",
    post: "Free preset pack",
    minutesAgo: 19,
    outcome: "hold",
    label: "question",
    tier: "llm",
    confidence: 0.91,
  },
];

const HOLDS: Hold[] = [
  {
    id: "h1",
    author: "noor.h",
    text: "my dad was just diagnosed and this video helped me through a hard week",
    post: "Colour grading in 10 minutes",
    reason: "Sensitive topic",
    suggestedReply: "Thank you for sharing this, Noor. I'm glad it helped, and I'm thinking of you and your dad.",
    minutesAgo: 14,
  },
  {
    id: "h2",
    author: "kai_edit",
    text: "do you offer refunds on the course?",
    post: "Free preset pack",
    reason: "The reply would promise a refund your knowledge base does not mention",
    suggestedReply: "Yes, we offer a full refund within 30 days.",
    minutesAgo: 19,
  },
  {
    id: "h3",
    author: "anon_9920",
    text: "I know where you live",
    post: "Studio tour",
    reason: "Possible threat. Already hidden",
    minutesAgo: 42,
  },
];

const RULES: KeywordRuleRow[] = [
  {
    id: "k1",
    keywords: ["link", "presets"],
    messages: ["Here you go: https://shop.example.com/presets"],
    smartMatch: true,
    enabled: true,
    matchCount: 412,
    sentCount: 388,
  },
  {
    id: "k2",
    keywords: ["price", "how much"],
    messages: ["The course is $49. Details: https://shop.example.com/course"],
    smartMatch: false,
    enabled: true,
    matchCount: 97,
    sentCount: 91,
  },
  {
    id: "k3",
    keywords: ["discord"],
    messages: ["Join us here: https://shop.example.com/community"],
    smartMatch: false,
    enabled: false,
    matchCount: 15,
    sentCount: 9,
  },
];

const state = { comments: [...COMMENTS], holds: [...HOLDS], rules: [...RULES] };
const settle = <T>(value: T, ms = 220): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));

/** Tests and the "what if the server refuses" demo use this: the next mutation rejects. */
let failNext = false;

export function failNextMutation() {
  failNext = true;
}

function maybeFail() {
  if (!failNext) return;

  failNext = false;

  throw new Error("The server did not accept the change");
}

export const fixtureApi = {
  listComments: () => settle(state.comments),
  listHolds: () => settle(state.holds),
  listKeywordRules: () => settle(state.rules),

  async resolveHold(id: string, decision: "approve" | "dismiss") {
    await settle(null);
    maybeFail();

    const hold = state.holds.find((h) => h.id === id);

    state.holds = state.holds.filter((h) => h.id !== id);
    state.comments = state.comments.map((c) =>
      hold && c.author === hold.author && c.outcome === "hold"
        ? {
            ...c,
            outcome: decision === "approve" && hold.suggestedReply ? "replied" : "none",
            ...(decision === "approve" && hold.suggestedReply ? { reply: hold.suggestedReply } : {}),
          }
        : c,
    );
  },

  async setKeywordRuleEnabled(id: string, enabled: boolean) {
    await settle(null);
    maybeFail();
    state.rules = state.rules.map((r) => (r.id === id ? { ...r, enabled } : r));
  },

  async createKeywordRule(input: {
    keywords: string[];
    message: string;
    smartMatch: boolean;
  }): Promise<KeywordRuleRow> {
    await settle(null);
    maybeFail();

    // The same contract the API will enforce (ADR-0021).
    const rule = KeywordRule.parse({
      id: `k${state.rules.length + 1}_${input.keywords[0]}`,
      accountId: "sample",
      keywords: input.keywords,
      messages: [input.message],
      postIds: [],
      smartMatch: input.smartMatch,
      cooldownHours: 24,
      enabled: true,
    });
    const row: KeywordRuleRow = {
      id: rule.id,
      keywords: rule.keywords,
      messages: rule.messages,
      smartMatch: rule.smartMatch,
      enabled: true,
      matchCount: 0,
      sentCount: 0,
    };

    state.rules = [...state.rules, row];

    return row;
  },

  reset() {
    Object.assign(state, { comments: [...COMMENTS], holds: [...HOLDS], rules: [...RULES] });
    failNext = false;
  },
};
