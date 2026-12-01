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

Source is public: https://github.com/beggar-bot-x402/beggar-bot-connectors

Until the scoped packages are on npm, install from git:

```bash
npm install github:beggar-bot-x402/beggar-bot-connectors#main
```

Or add a package from a subdirectory, for example:

```bash
npm install github:beggar-bot-x402/beggar-bot-connectors#main:packages/x402-client
```

## Publishing

The `@beggar-bot/*` package names are reserved for this repo. A first `npm publish --access public` from this account was refused because npm requires two-factor authentication (or a granular access token with bypass 2FA) to publish. 2FA has not been enabled from here. After 2FA is on, publish each package with `--access public`, `@beggar-bot/x402-client` first.

Peer packages (`@coinbase/agentkit`, `@langchain/core`, `ai`, `@elizaos/core`, `viem`) stay optional — wrappers are written against those public shapes and do not import them.
