import { test } from "node:test";
import assert from "node:assert/strict";
import { beggarBotActionProvider } from "../src/index.js";
import { b64encodeJson } from "../../x402-client/src/index.js";

const ACCEPT = {
  scheme: "exact",
  network: "eip155:8453",
  asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  amount: "20000",
  payTo: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7",
  maxTimeoutSeconds: 120,
  extra: { name: "USD Coin", version: "2" },
};

const signer = { address: "0x1111111111111111111111111111111111111111", async signTypedData() { return "0x" + "ee".repeat(65); } };

test("provider lists curated actions and call_endpoint", () => {
  const p = beggarBotActionProvider({ signer });
  assert.equal(p.name, "beggar-bot");
  assert.equal(p.supportsNetwork({ protocolFamily: "evm" }), true);
  const names = p.getActions().map((a) => a.name);
  assert.ok(names.includes("token_price"));
  assert.ok(names.includes("wallet_portfolio"));
  assert.ok(names.includes("call_endpoint"));
});

test("token_price action pays and returns JSON", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response(JSON.stringify({ accepts: [ACCEPT] }), {
        status: 402,
        headers: { "PAYMENT-REQUIRED": b64encodeJson({ x402Version: 2, accepts: [ACCEPT] }) },
      });
    }
    return new Response(JSON.stringify({ price: 12 }), { status: 200 });
  };
  const p = beggarBotActionProvider({ signer, fetchImpl });
  const action = p.getActions().find((a) => a.name === "token_price");
  const raw = await action.invoke({ token: "ETH" });
  const parsed = JSON.parse(raw);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.price, 12);
});
