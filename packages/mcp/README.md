# @beggar-bot/mcp

Source: [https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/mcp](https://github.com/beggar-bot-x402/beggar-bot-connectors/tree/main/packages/mcp)

Talk to the live Beggar Bot MCP at `https://beggar-bot-demand.beggarbot.workers.dev/mcp` (streamable HTTP). Each JSON-RPC call that hits a paid tool is retried with an x402 payment signed by the **buyer's** wallet.

```js
import { BeggarBotMcp } from "@beggar-bot/mcp";

const mcp = new BeggarBotMcp({ signer });
const tools = await mcp.listTools();
const result = await mcp.callTool("token_price", { token: "ETH" }); // actual MCP tool names may differ; or use HTTP catalog via the sibling packages
```

`initialize` and `tools/list` are attempted first; if the server 402s them, the same buyer signer pays.
