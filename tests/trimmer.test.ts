import test from "node:test";
import assert from "node:assert/strict";
import { countTokens, estimateTokens, normalizeConversation, trimConversation } from "../src/trimmer.ts";
import { parseArgs } from "../src/cli.ts";

test("estimateTokens rounds up by four characters", () => {
  assert.equal(estimateTokens("abcdefgh"), 2);
  assert.equal(estimateTokens("a"), 1);
});

test("countTokens includes role overhead", () => {
  const messages = [
    { role: "user", content: "abcd" },
    { role: "assistant", content: "efgh" },
  ];
  assert.equal(countTokens(messages, () => 1), 10);
});

test("normalize accepts bare arrays", () => {
  const doc = normalizeConversation([{ content: "hello" }]);
  assert.equal(doc.messages[0].role, "user");
});

test("trim drops oldest non-system messages", () => {
  const input = {
    messages: [
      { role: "system", content: "rules" },
      { role: "user", content: "one" },
      { role: "assistant", content: "two" },
      { role: "user", content: "three" },
    ],
  };
  const result = trimConversation(input, { maxTokens: 12, estimator: () => 1 });
  assert.equal(result.dropped, 2);
  assert.equal(result.finalTokens, 10);
  assert.deepEqual(result.document.messages.map((message) => message.role), ["system", "user"]);
});

test("trim can drop system messages when requested", () => {
  const input = {
    messages: [
      { role: "system", content: "rules" },
      { role: "user", content: "one" },
      { role: "assistant", content: "two" },
    ],
  };
  const result = trimConversation(input, { maxTokens: 6, estimator: () => 1, keepSystem: false });
  assert.equal(result.dropped, 2);
  assert.deepEqual(result.document.messages.map((message) => message.role), ["assistant"]);
});

test("trim rejects zero ceiling", () => {
  assert.throws(() => trimConversation({ messages: [] }, { maxTokens: 0 }), /positive/);
});

test("parseArgs reads flags", () => {
  const options = parseArgs(["chat.json", "--max-tokens", "1200", "--drop-system", "--pretty"]);
  assert.equal(options.file, "chat.json");
  assert.equal(options.maxTokens, 1200);
  assert.equal(options.keepSystem, false);
  assert.equal(options.pretty, true);
});

test("parseArgs rejects missing file", () => {
  assert.throws(() => parseArgs(["--max-tokens", "100"]), /input file/);
});
