import { test } from "node:test";
import { strict as assert } from "node:assert";
import { parseBrain } from "./copilot-model";
test("claude selecionado vira claude", () => assert.equal(parseBrain("claude"), "claude"));
test("qualquer outro valor usa ChatGPT", () => { assert.equal(parseBrain(null), "gpt"); assert.equal(parseBrain("x"), "gpt"); });
