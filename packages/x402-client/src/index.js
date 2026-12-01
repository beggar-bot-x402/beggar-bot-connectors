import { createHash, randomBytes } from "node:crypto";
import { CATALOG, DEFAULT_BASE_URL, DEFAULT_PRICE_USD, BASE_USDC, jsonSchemaFor } from "./catalog.js";

export { CATALOG, DEFAULT_BASE_URL, DEFAULT_PRICE_USD, BASE_USDC, jsonSchemaFor };

const TRANSFER_TYPES = {
  EIP712Domain: [
    { name: "name", type: "string" },
    { name: "version", type: "string" },
    { name: "chainId", type: "uint256" },
    { name: "verifyingContract", type: "address" },
  ],
  TransferWithAuthorization: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "validAfter", type: "uint256" },
    { name: "validBefore", type: "uint256" },
    { name: "nonce", type: "bytes32" },
  ],
};

export class X402Error extends Error {
  constructor(message, extra = {}) {
    super(message);
    this.name = "X402Error";
    Object.assign(this, extra);
  }
}

export function privateKeySigner(privateKey, signTypedData) {
  if (!privateKey || typeof privateKey !== "string") {
    throw new X402Error("privateKeySigner needs the buyer's 0x private key, or pass a signer object instead");
  }
  if (typeof signTypedData !== "function") {
    throw new X402Error(
      "privateKeySigner(key, signTypedData) needs a signTypedData function (for example a viem Account.signTypedData bound to that account). Prefer passing a viem Account as { signer } so the key never enters this package.",
    );
  }
  // This helper deliberately does not derive the address or hold the key.
  // Callers should use a viem/CDP account: { address, signTypedData }.
  throw new X402Error(
    "Use a signer object { address, signTypedData } from viem or your wallet. This package will not load a raw private key itself.",
  );
}

export function asSigner(signer) {
  if (!signer || typeof signer.signTypedData !== "function" || !signer.address) {
    throw new X402Error("signer must have address and signTypedData(typedData)");
  }
  return signer;
}

function headerMap(headers) {
  const out = {};
  if (!headers) return out;
  if (typeof headers.forEach === "function") {
    headers.forEach((v, k) => {
      out[String(k).toLowerCase()] = v;
    });
  } else {
    for (const [k, v] of Object.entries(headers)) out[String(k).toLowerCase()] = v;
  }
  return out;
}

export function b64encodeJson(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function b64decodeJson(s) {
  const pad = s + "=".repeat((4 - (s.length % 4)) % 4);
  return JSON.parse(Buffer.from(pad, "base64").toString("utf8"));
}

export function chainIdOf(network) {
  const n = String(network || "");
  if (n.startsWith("eip155:")) return Number(n.split(":")[1]);
  if (n === "base" || n === "base-mainnet") return 8453;
  throw new X402Error(`unsupported x402 network ${network}`);
}

export function pickAccept(paymentRequired) {
  const accepts = paymentRequired?.accepts || [];
  if (!accepts.length) throw new X402Error("402 had no accepts[]");
  return accepts[0];
}

export function assertPrice(accept, maxUsd = DEFAULT_PRICE_USD) {
  const amount = String(accept.amount ?? accept.maxAmountRequired ?? "");
  if (!/^\d+$/.test(amount)) throw new X402Error(`bad x402 amount ${amount}`);
  const atomic = BigInt(amount);
  const usd = Number(atomic) / 1e6;
  const network = accept.network || "";
  const asset = String(accept.asset || "").toLowerCase();
  if (usd - maxUsd > 1e-12) {
    throw new X402Error(`x402 price $${usd} exceeds cap $${maxUsd}`, { usd, atomic: amount, accept });
  }
  if (!["eip155:8453", "base", "base-mainnet"].includes(network)) {
    throw new X402Error(`x402 network ${network} is not Base`, { accept });
  }
  if (asset && asset !== BASE_USDC.toLowerCase()) {
    throw new X402Error(`x402 asset ${accept.asset} is not Base USDC`, { accept });
  }
  return { atomic: amount, usd, network, asset: accept.asset, payTo: accept.payTo || accept.pay_to };
}

export async function signExact(accept, signer, { now = Math.floor(Date.now() / 1000) } = {}) {
  const s = asSigner(signer);
  const extra = accept.extra || {};
  const { atomic, payTo } = assertPrice(accept, accept._maxUsd ?? DEFAULT_PRICE_USD);
  const timeout = Number(accept.maxTimeoutSeconds || accept.max_timeout_seconds || 120);
  const validBefore = now + Math.max(timeout - 30, 60);
  const nonce = "0x" + randomBytes(32).toString("hex");
  const message = {
    from: s.address,
    to: payTo,
    value: BigInt(atomic),
    validAfter: 0n,
    validBefore: BigInt(validBefore),
    nonce,
  };
  const domain = {
    name: extra.name || "USD Coin",
    version: String(extra.version || "2"),
    chainId: chainIdOf(accept.network),
    verifyingContract: accept.asset,
  };
  const typed = {
    types: { TransferWithAuthorization: TRANSFER_TYPES.TransferWithAuthorization },
    primaryType: "TransferWithAuthorization",
    domain,
    message,
  };
  const signature = await s.signTypedData(typed);
  return {
    inner: {
      authorization: {
        from: s.address,
        to: payTo,
        value: String(atomic),
        validAfter: "0",
        validBefore: String(validBefore),
        nonce,
      },
      signature,
    },
    accept,
    atomic,
    payTo,
  };
}

export function paymentHeaders(inner, accept, paymentRequired, version) {
  if (version === 2) {
    const payload = { x402Version: 2, payload: inner, accepted: accept };
    if (paymentRequired && typeof paymentRequired.resource === "object" && paymentRequired.resource) {
      payload.resource = paymentRequired.resource;
      if (paymentRequired.extensions) payload.extensions = paymentRequired.extensions;
    }
    return { "PAYMENT-SIGNATURE": b64encodeJson(payload), "x402-version": "2" };
  }
  const net = accept.network;
  const netV1 = ["eip155:8453", "base", "base-mainnet"].includes(net) ? "base" : net;
  const payload = { x402Version: 1, scheme: accept.scheme || "exact", network: netV1, payload: inner };
  return { "X-PAYMENT": b64encodeJson(payload) };
}

export async function parse402(res) {
  const headers = headerMap(res.headers);
  let v2 = null;
  if (headers["payment-required"]) {
    try {
      v2 = b64decodeJson(headers["payment-required"]);
    } catch (err) {
      throw new X402Error(`PAYMENT-REQUIRED decode failed: ${err.message}`);
    }
  }
  let v1 = null;
  try {
    v1 = await res.clone().json();
  } catch {
    v1 = null;
  }
  const paymentRequired = v2?.accepts ? v2 : v1;
  if (!paymentRequired) throw new X402Error("could not parse 402 payment requirements");
  const version = v2?.accepts ? 2 : 1;
  return { paymentRequired, version, body: v1 };
}

export function decodePaymentResponse(headers) {
  const h = headerMap(headers);
  const raw = h["payment-response"] || h["x-payment-response"];
  if (!raw) return null;
  try {
    return b64decodeJson(raw);
  } catch {
    return { _raw: String(raw).slice(0, 200), _decode_error: true };
  }
}

export function resolveUrl(pathOrUrl, { baseUrl = DEFAULT_BASE_URL, query } = {}) {
  const base = baseUrl.replace(/\/$/, "");
  const url = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${base}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
  const u = new URL(url);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") u.searchParams.set(k, String(v));
    }
  }
  return u.toString();
}

async function doFetch(url, { method = "GET", headers, body, fetchImpl = globalThis.fetch, timeout = 45_000 } = {}) {
  if (typeof fetchImpl !== "function") throw new X402Error("fetch is not available");
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    return await fetchImpl(url, { method, headers, body, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}

/**
 * Call a Beggar Bot (or any x402) URL, paying from the buyer's signer if a 402 is returned.
 */
export async function paidRequest(pathOrUrl, options = {}) {
  const {
    method = "GET",
    query,
    body,
    signer,
    baseUrl = DEFAULT_BASE_URL,
    maxUsd = DEFAULT_PRICE_USD,
    fetchImpl = globalThis.fetch,
    headers: extraHeaders,
    timeout,
  } = options;
  const s = asSigner(signer);
  const url = resolveUrl(pathOrUrl, { baseUrl, query });
  const headers = { accept: "application/json", "user-agent": "beggar-bot-x402-client/0.1.0", ...(extraHeaders || {}) };
  let encodedBody;
  if (body !== undefined && method !== "GET" && method !== "HEAD") {
    encodedBody = typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body);
    if (!headers["content-type"]) headers["content-type"] = "application/json";
  }
  const first = await doFetch(url, { method, headers, body: encodedBody, fetchImpl, timeout });
  if (first.status !== 402) {
    return packResult(first, null);
  }
  const { paymentRequired, version } = await parse402(first);
  const accept = pickAccept(paymentRequired);
  accept._maxUsd = maxUsd;
  const { inner } = await signExact(accept, s);
  const payHeaders = { ...headers, ...paymentHeaders(inner, accept, paymentRequired, version) };
  const second = await doFetch(url, { method, headers: payHeaders, body: encodedBody, fetchImpl, timeout });
  const payment = decodePaymentResponse(second.headers);
  if (second.status === 402) {
    throw new X402Error(`payment was rejected (still 402)`, { payment, status: second.status });
  }
  return packResult(second, payment);
}

async function packResult(res, payment) {
  const text = await res.text();
  let data = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.status >= 200 && res.status < 300, status: res.status, data, payment, headers: headerMap(res.headers) };
}

export async function paidGet(pathOrUrl, query, options = {}) {
  return paidRequest(pathOrUrl, { ...options, method: "GET", query });
}

export async function paidPost(pathOrUrl, body, options = {}) {
  return paidRequest(pathOrUrl, { ...options, method: "POST", body, query: options.query });
}

export async function callCatalog(name, args, options = {}) {
  const entry = CATALOG.find((e) => e.name === name);
  if (!entry) throw new X402Error(`unknown catalog tool ${name}`);
  for (const [k, spec] of Object.entries(entry.params || {})) {
    if (spec.required && (args?.[k] === undefined || args?.[k] === "")) {
      throw new X402Error(`${name} requires ${k}`);
    }
  }
  return paidRequest(entry.path, { ...options, method: entry.method, query: args });
}

// Keep crypto import used so tree/tests can hash payloads if needed.
export function sha256Json(obj) {
  return createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}
