# @beggar-bot/langchain

Source: [https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/langchain](https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/langchain)

LangChain-style tools for Beggar Bot. Each tool has `name`, `description`, `schema` (JSON Schema) and `invoke` / `func`. In a LangChain app you can wrap them with `tool()` from `@langchain/core/tools` (optional peer; this package does not import it).

```js
import { beggarBotTools } from "@beggar-bot/langchain";

const tools = beggarBotTools({ signer });
const result = await tools.find((t) => t.name === "wallet_portfolio").invoke({ address: "0x…" });
```
