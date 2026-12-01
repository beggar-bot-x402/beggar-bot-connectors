import { test } from "node:test";
import assert from "node:assert/strict";
import { beggarBotTools } from "../src/index.js";
import { b64encodeJson } from "../../x402-client/src/index.js";

const ACCEPT = {
  scheme: "exact", network: "base", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  amount: "20000", payTo: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7", maxTimeoutSeconds: 120,
  extra: { name: "USD Coin", version: "2" },
};
const signer = { address: "0x1111111111111111111111111111111111111111", async signTypedData() { return "0x" + "11".repeat(65); } };

test("tools include schema and invoke/func", async () => {
  const tools = beggarBotTools({ signer, fetchImpl: async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }) });
  const t = tools.find((x) => x.name === "gas_fee");
  assert.ok(t.schema.properties.chain);
  const out = JSON.parse(await t.func({ chain: "base" }));
  assert.equal(out.ok, true);
  assert.equal(typeof t.invoke, "function");
  assert.equal(typeof t.call, "function");
});

test("call_endpoint hits a custom path", async () => {
  let seen;
  const fetchImpl = async (url) => { seen = url; return new Response(JSON.stringify({ peg: 1 }), { status: 200 }); };
  const t = beggarBotTools({ signer, fetchImpl }).find((x) => x.name === "call_endpoint");
  const out = JSON.parse(await t.invoke({ path: "/v1/stablepeg", query: { token: "USDC" } }));
  assert.match(seen, /\/v1\/stablepeg\?token=USDC/);
  assert.equal(out.data.peg, 1);
});
