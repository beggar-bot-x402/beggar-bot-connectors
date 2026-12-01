import { test } from "node:test";
import assert from "node:assert/strict";
import { beggarBotPlugin } from "../src/index.js";

const signer = { address: "0x1111111111111111111111111111111111111111", async signTypedData() { return "0x" + "33".repeat(65); } };

test("plugin exposes actions with validate and handler", async () => {
  const plugin = beggarBotPlugin({
    signer,
    fetchImpl: async () => new Response(JSON.stringify({ name: "vitalik.eth", address: "0xab" }), { status: 200 }),
  });
  assert.equal(plugin.name, "beggar-bot");
  const action = plugin.actions.find((a) => a.name === "BEGGAR_ENS_RESOLVE");
  assert.equal(await action.validate(), true);
  const result = await action.handler(null, null, null, { name: "vitalik.eth" });
  assert.equal(result.success, true);
  assert.equal(result.data.name, "vitalik.eth");
});
