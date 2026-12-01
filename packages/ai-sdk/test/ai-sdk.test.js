import { test } from "node:test";
import assert from "node:assert/strict";
import { beggarBotAiTools } from "../src/index.js";

const signer = { address: "0x1111111111111111111111111111111111111111", async signTypedData() { return "0x" + "22".repeat(65); } };

test("returns execute + inputSchema tools", async () => {
  const tools = beggarBotAiTools({
    signer,
    fetchImpl: async () => new Response(JSON.stringify({ headlines: [] }), { status: 200 }),
  });
  assert.ok(tools.crypto_news.inputSchema.properties.q);
  assert.ok(tools.crypto_news.parameters);
  const result = await tools.crypto_news.execute({ q: "BTC" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data, { headlines: [] });
});
