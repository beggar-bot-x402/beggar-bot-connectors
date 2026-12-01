import { asSigner, callCatalog, paidRequest, CATALOG, jsonSchemaFor } from "@beggar-bot/x402-client";

export function beggarBotAiTools(opts = {}) {
  const signer = asSigner(opts.signer);
  const common = { ...opts, signer };
  const tools = {};
  for (const entry of CATALOG) {
    const schema = jsonSchemaFor(entry);
    const execute = async (args) => pack(await callCatalog(entry.name, args, common));
    tools[entry.name] = { description: entry.description, inputSchema: schema, parameters: schema, execute };
  }
  const callSchema = {
    type: "object",
    properties: {
      path: { type: "string", description: "Path or URL, e.g. /v1/stablepeg" },
      query: { type: "object", description: "Optional query parameters" },
    },
    required: ["path"],
  };
  tools.call_endpoint = {
    description: "Call any Beggar Bot path (600+ routes) at $0.02 USDC via x402. Pass path and optional query.",
    inputSchema: callSchema,
    parameters: callSchema,
    execute: async (args) => pack(await paidRequest(args.path, { ...common, method: "GET", query: args.query })),
  };
  return tools;
}

function pack(result) {
  return { ok: result.ok, status: result.status, data: result.data, tx: result.payment?.transaction || null };
}

export function beggarBotVercelAiTools(opts) {
  return beggarBotAiTools(opts);
}
