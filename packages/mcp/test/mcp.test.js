import { test } from "node:test";
import assert from "node:assert/strict";
import { BeggarBotMcp } from "../src/index.js";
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

const signer = {
  address: "0x1111111111111111111111111111111111111111",
  async signTypedData() {
    return "0x" + "cd".repeat(65);
  },
};

function mockFetch(handler) {
  return async (url, init) => handler(url, init);
}

test("listTools pays a 402 then returns tools", async () => {
  let calls = 0;
  const fetchImpl = mockFetch(async (url, init) => {
    calls += 1;
    assert.match(url, /\/mcp$/);
    const body = JSON.parse(init.body);
    if (calls === 1) {
      assert.equal(body.method, "tools/list");
      return new Response(JSON.stringify({ accepts: [ACCEPT] }), {
        status: 402,
        headers: { "PAYMENT-REQUIRED": b64encodeJson({ x402Version: 2, accepts: [ACCEPT] }) },
      });
    }
    assert.ok(init.headers["PAYMENT-SIGNATURE"]);
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { tools: [{ name: "ens_resolve" }] } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });
  const mcp = new BeggarBotMcp({ signer, fetchImpl });
  const { tools } = await mcp.listTools();
  assert.equal(tools[0].name, "ens_resolve");
  assert.equal(calls, 2);
});

test("callTool posts tools/call", async () => {
  const fetchImpl = mockFetch(async (_url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.method, "tools/call");
    assert.equal(body.params.name, "demo");
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { content: [{ type: "text", text: "ok" }] } }), { status: 200 });
  });
  const mcp = new BeggarBotMcp({ signer, fetchImpl });
  const { result } = await mcp.callTool("demo", { q: 1 });
  assert.equal(result.content[0].text, "ok");
});
