# @beggar-bot/ai-sdk

Source: [https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/ai-sdk](https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/ai-sdk)

Vercel AI SDK-style tools for Beggar Bot. Each tool is `{ description, inputSchema, execute }` (AI SDK 5 `inputSchema` shape; `parameters` is also set for SDK 4). Spread them into `generateText({ tools })`.

```js
import { beggarBotAiTools } from "@beggar-bot/ai-sdk";
import { generateText } from "ai";

const tools = beggarBotAiTools({ signer });
await generateText({ model, tools, prompt: "What is the ETH price on Base?" });
```

This package does not import `ai` (optional peer).
