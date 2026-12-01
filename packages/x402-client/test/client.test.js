import { test } from "node:test";
import assert from "node:assert/strict";
import {
  b64encodeJson,
  b64decodeJson,
  pickAccept,
  assertPrice,
  signExact,
  paymentHeaders,
  paidGet,
  callCatalog,
  X402Error,
  CATALOG,
} from "../src/index.js";

const ACCEPT = {
  scheme: "exact",
  network: "eip155:8453",
  asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  amount: "20000",
  payTo: "0x719227f384b66BFEF00093D6d8d32fA9dC2B40e7",
  maxTimeoutSeconds: 120,
  extra: { name: "USD Coin", version: "2" },
};

function signer() {
  return {
    address: "0xBFeF75003A9381498D54b25272173ad1f823968C",
    async signTypedData(typed) {
      assert.equal(typed.primaryType, "TransferWithAuthorization");
      assert.equal(typed.domain.chainId, 8453);
      assert.equal(typed.message.to, ACCEPT.payTo);
      return "0x" + "ab".repeat(65);
    },
  };
}

test("catalog has the curated tools", () => {
  const names = CATALOG.map((e) => e.name);
  for (const n of ["token_price", "wallet_portfolio", "gas_fee", "ens_resolve", "fetch_page", "crypto_news"]) {
    assert.ok(names.includes(n), n);
  }
});

test("base64 roundtrip", () => {
  const obj = { a: 1, b: "x" };
  assert.deepEqual(b64decodeJson(b64encodeJson(obj)), obj);
});

test("assertPrice accepts $0.02 and rejects $1", () => {
  assert.equal(assertPrice(ACCEPT).usd, 0.02);
  assert.throws(() => assertPrice({ ...ACCEPT, amount: "1000000" }), X402Error);
});

test("signExact and v2 payment header", async () => {
  const { inner } = await signExact(ACCEPT, signer());
  assert.equal(inner.authorization.value, "20000");
  assert.match(inner.signature, /^0x[0-9a-f]+$/);
  const headers = paymentHeaders(inner, ACCEPT, { accepts: [ACCEPT], resource: { url: "https://example/mcp" } }, 2);
  assert.ok(headers["PAYMENT-SIGNATURE"]);
  const payload = b64decodeJson(headers["PAYMENT-SIGNATURE"]);
  assert.equal(payload.x402Version, 2);
  assert.equal(payload.payload.authorization.from, signer().address);
});

test("paidGet pays a 402 then returns the body", async () => {
  let calls = 0;
  const fetchImpl = async (url, init) => {
    calls += 1;
    if (calls === 1) {
      assert.equal(new URL(url).pathname, "/v1/token-price");
      assert.ok(!init.headers["PAYMENT-SIGNATURE"]);
      return new Response(JSON.stringify({ accepts: [ACCEPT] }), {
        status: 402,
        headers: {
          "content-type": "application/json",
          "PAYMENT-REQUIRED": b64encodeJson({ x402Version: 2, accepts: [ACCEPT] }),
        },
      });
    }
    assert.ok(init.headers["PAYMENT-SIGNATURE"]);
    return new Response(JSON.stringify({ ok: true, price: 3000 }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "PAYMENT-RESPONSE": b64encodeJson({ success: true, transaction: "0xabc", network: "base" }),
      },
    });
  };
  const { ok, data, payment } = await paidGet("/v1/token-price", { token: "ETH" }, { signer: signer(), fetchImpl });
  assert.equal(ok, true);
  assert.equal(data.price, 3000);
  assert.equal(payment.transaction, "0xabc");
  assert.equal(calls, 2);
});

test("callCatalog requires known args", async () => {
  await assert.rejects(() => callCatalog("token_price", {}, { signer: signer(), fetchImpl: async () => new Response("") }), /requires token/);
});

test("unknown catalog name fails", async () => {
  await assert.rejects(() => callCatalog("nope", {}, { signer: signer() }), /unknown catalog/);
});

test("pickAccept", () => {
  assert.equal(pickAccept({ accepts: [ACCEPT] }).amount, "20000");
  assert.throws(() => pickAccept({ accepts: [] }), X402Error);
});
