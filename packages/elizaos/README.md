# @beggar-bot/elizaos

Source: [https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/elizaos](https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/elizaos)

ElizaOS plugin for Beggar Bot. Register `beggarBotPlugin({ signer })` in your character's `plugins` list. Each action calls a paid route at $0.02 USDC; the **buyer's** signer is required (pass it in, or set `BEGGAR_BOT_SIGNER` in your host — a raw key is never read from env by this package; supply a signer object from your runtime).

```js
import { beggarBotPlugin } from "@beggar-bot/elizaos";

export const plugin = beggarBotPlugin({ signer });
// plugin.name, plugin.actions, plugin.description
```

This package does not import `@elizaos/core` (optional peer). Actions follow the public `{ name, description, validate, handler, similes }` shape and return `{ success, text, data }`.
