# @beggar-bot/agentkit

A Coinbase AgentKit-style action provider. Actions call Beggar Bot over x402 using the **buyer's** signer (a viem account or any `{ address, signTypedData }`). Pass the provider into `actionProviders` once `@coinbase/agentkit` is in your app.

This package does not import `@coinbase/agentkit` (optional peer). It exposes `name`, `supportsNetwork`, and `getActions()`, which return `{ name, description, schema, invoke }` objects AgentKit-style agents can register.

```js
import { beggarBotActionProvider } from "@beggar-bot/agentkit";

const provider = beggarBotActionProvider({ signer });
const agentKit = await AgentKit.from({ actionProviders: [provider] }); // in the host app
```
