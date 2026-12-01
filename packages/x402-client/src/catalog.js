/** Curated routes used by the framework wrappers. Any of the 600+ routes can still be called via paidGet/paidRequest. */
export const DEFAULT_BASE_URL = "https://beggar-bot-demand.beggarbot.workers.dev";
export const DEFAULT_PRICE_USD = 0.02;
export const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export const CATALOG = [
  {
    name: "token_price",
    path: "/v1/token-price",
    method: "GET",
    description:
      "Token price in USD on Base or another supported chain. $0.02 USDC via x402. Pass token (symbol or contract) and optional chain.",
    params: {
      token: { type: "string", required: true, description: "Token symbol or contract address, e.g. ETH or 0x…" },
      chain: { type: "string", required: false, description: "Chain id or name, default base" },
    },
  },
  {
    name: "wallet_portfolio",
    path: "/v1/wallet-portfolio",
    method: "GET",
    description:
      "Wallet portfolio: native and token balances for an address. $0.02 USDC via x402. Pass address and optional chain.",
    params: {
      address: { type: "string", required: true, description: "0x wallet address" },
      chain: { type: "string", required: false, description: "Chain id or name, default base" },
      tokens: { type: "string", required: false, description: "Optional comma-separated token list" },
    },
  },
  {
    name: "gas_fee",
    path: "/v1/gas-fee",
    method: "GET",
    description:
      "Current gas fee and USD cost estimates for a transfer, USDC payment, swap or approve. $0.02 USDC via x402.",
    params: {
      chain: { type: "string", required: false, description: "Chain, default base" },
      gas_limit: { type: "string", required: false, description: "Optional gas limit" },
    },
  },
  {
    name: "ens_resolve",
    path: "/v1/ens",
    method: "GET",
    description:
      "ENS resolve / lookup: .eth name to address (and records), with spoofing flags. $0.02 USDC via x402.",
    params: {
      name: { type: "string", required: true, description: "ENS name, e.g. vitalik.eth" },
    },
  },
  {
    name: "fetch_page",
    path: "/v1/fetch",
    method: "GET",
    description:
      "Fetch a public URL and return clean markdown (title, links, word count). SSRF-safe. $0.02 USDC via x402.",
    params: {
      url: { type: "string", required: true, description: "Public https URL to fetch" },
    },
  },
  {
    name: "crypto_news",
    path: "/v1/crypto-news",
    method: "GET",
    description:
      "Latest crypto headlines from major outlets, merged and deduped. $0.02 USDC via x402.",
    params: {
      q: { type: "string", required: false, description: "Optional keyword or ticker filter, e.g. BTC" },
      hours: { type: "string", required: false, description: "Optional time window in hours" },
      limit: { type: "string", required: false, description: "Optional max headlines" },
    },
  },
  {
    name: "token_info",
    path: "/v1/token-info",
    method: "GET",
    description: "Token metadata and basic checks for a symbol or contract. $0.02 USDC via x402.",
    params: {
      token: { type: "string", required: true, description: "Token symbol or contract address" },
      chain: { type: "string", required: false, description: "Chain, default base" },
    },
  },
  {
    name: "perp_funding",
    path: "/v1/perpfunding",
    method: "GET",
    description: "Perpetual futures funding rates. $0.02 USDC via x402.",
    params: {
      coins: { type: "string", required: false, description: "Optional comma-separated symbols, e.g. BTC,ETH" },
      sort: { type: "string", required: false, description: "Optional sort key" },
      limit: { type: "string", required: false, description: "Optional max rows" },
    },
  },
];

export function jsonSchemaFor(entry) {
  const properties = {};
  const required = [];
  for (const [name, spec] of Object.entries(entry.params || {})) {
    properties[name] = { type: spec.type || "string", description: spec.description };
    if (spec.required) required.push(name);
  }
  return { type: "object", properties, required, additionalProperties: false };
}
