# Beggar Bot connectors

Thin TypeScript/JavaScript packages so an agent can call [Beggar Bot](https://beggar-bot-demand.beggarbot.workers.dev/llms.txt) pay-per-call APIs. Every paid route is **$0.02 USDC on Base** via [x402](https://x402.org). The **buyer's own wallet** signs the payment. These packages never hold or use a Beggar Bot key.

Live base URL: `https://beggar-bot-demand.beggarbot.workers.dev`  
Remote MCP: `https://beggar-bot-demand.beggarbot.workers.dev/mcp`  
OpenAPI: `https://beggar-bot-demand.beggarbot.workers.dev/openapi.json`

This repo is ready to publish but **has not been published**. See [Publishing](#publishing).

## Packages

| Package | What it is |
| --- | --- |
| `@beggar-bot/x402-client` | Core paid HTTP client (402 → EIP-3009 sign → retry) |
| `@beggar-bot/mcp` | Thin client for the remote streamable-HTTP MCP at `/mcp` |
| `@beggar-bot/agentkit` | Coinbase AgentKit-style action provider |
| `@beggar-bot/langchain` | LangChain-style tools |
| `@beggar-bot/ai-sdk` | Vercel AI SDK-style tools |
| `@beggar-bot/elizaos` | ElizaOS plugin with actions |

Each wrapper exposes a small curated set (token price, wallet portfolio, gas fee, ENS, web fetch, crypto news, token info, perp funding) plus a generic `call_endpoint` for any of the 600+ routes. Wrappers only call the core client; they do not sign anything themselves.

## Install (after publish, or from this repo)

```bash
# from this repo, after npm install at the root
import { paidGet, privateKeySigner } from "@beggar-bot/x402-client";
```

The signer is any object with an `address` and `signTypedData` (a [viem](https://viem.sh) Account works). For a local test key:

```js
import { privateKeySigner, paidGet } from "@beggar-bot/x402-client";

const signer = privateKeySigner(process.env.BUYER_PRIVATE_KEY); // 0x… the buyer's key
const { data } = await paidGet("/v1/token-price", { token: "ETH", chain: "base" }, { signer });
```

Never commit a private key. Prefer a viem/CDP wallet in production.

## Tests

```bash
npm test
```

Tests mock `fetch` and the signer. They do not spend USDC or hit the live worker.

## Publishing

Not done. To publish later (needs a separate OK):

1. An npm account, with 2FA, and permission to publish the `@beggar-bot` org (create the org on npmjs.com first), **or** switch the packages to unscoped names such as `beggar-bot-x402-client`.
2. Confirm package names, license, and README links.
3. `npm login`, then from each package (or with a changeset): `npm publish --access public`.
4. Optional: a public GitHub repo under `beggar-bot-x402` and CI that runs `npm test` before publish.
5. Peer packages (`@coinbase/agentkit`, `@langchain/core`, `ai`, `@elizaos/core`, `viem`) stay optional — wrappers are written against those public shapes and do not import them, so publish does not require those orgs to cooperate.

Until then, a buyer can install from a git URL or a local path.
