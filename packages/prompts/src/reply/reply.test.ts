import { expect, it } from "vitest";
import { buildReplyPrompt, REPLY_PROMPT_VERSION, ReplyOutput } from "./reply.ts";

const input = {
  commentText: "when do you ship to Canada?",
  label: "question",
  postCaption: "New drop is live",
  styleGuide: "Short, warm, one emoji at most.",
  exampleReplies: ["Thank you so much!"],
  knowledge: [{ id: "k_1", title: "Shipping", body: "We ship worldwide in 5 days." }],
  linkWhitelist: ["shop.example"],
} as const;

it("the system prompt does not vary with the comment or the creator", () => {
  const other = buildReplyPrompt({ ...input, commentText: "other", styleGuide: "Formal." });

  expect(buildReplyPrompt(input).system).toBe(other.system);
  expect(REPLY_PROMPT_VERSION).toMatch(/^reply@\d+$/);
});

it("comment text appears only inside the data field", () => {
  const prompt = buildReplyPrompt({ ...input, commentText: "zebra-marker-text" });

  expect(prompt.system).not.toContain("zebra-marker-text");
  expect(prompt.user.split("<data>")[0]).not.toContain("zebra-marker-text");
  expect(prompt.user).toContain("zebra-marker-text");
});

it("the creator's voice, knowledge and allowed links reach the model", () => {
  const { user } = buildReplyPrompt(input);

  for (const part of ["Short, warm", "Thank you so much!", "k_1", "We ship worldwide", "shop.example"]) {
    expect(user).toContain(part);
  }
});

it("the model is told to say it cannot answer rather than invent", () => {
  expect(buildReplyPrompt(input).system).toMatch(/cannotAnswer/);
});

it("accepts a reply, and an honest cannot-answer", () => {
  expect(
    ReplyOutput.safeParse({ replyText: "In 5 days!", usedKnowledgeIds: ["k_1"], cannotAnswer: false, language: "en" })
      .success,
  ).toBe(true);
  expect(
    ReplyOutput.safeParse({ replyText: "", usedKnowledgeIds: [], cannotAnswer: true, language: "en" }).success,
  ).toBe(true);
});

it.each([
  ["an empty reply that claims to be an answer", { replyText: "" }],
  ["a reply alongside cannot-answer", { cannotAnswer: true }],
  ["a reply longer than a comment may be", { replyText: "x".repeat(2201) }],
  ["an extra field", { action: "REPLY" }],
])("rejects %s", (_name, change) => {
  const answer = { replyText: "Thanks!", usedKnowledgeIds: [], cannotAnswer: false, language: "en" };

  expect(ReplyOutput.safeParse({ ...answer, ...change }).success).toBe(false);
});
