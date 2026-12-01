import { asSigner, callCatalog, paidRequest, CATALOG, jsonSchemaFor } from "@beggar-bot/x402-client";

export function beggarBotTools(opts = {}) {
  const signer = asSigner(opts.signer);
  const common = { ...opts, signer };
  const tools = CATALOG.map((entry) => makeTool({
    name: entry.name,
    description: entry.description,
    schema: jsonSchemaFor(entry),
    invoke: async (args) => pack(await callCatalog(entry.name, args, common)),
  }));
  tools.push(makeTool({
    name: "call_endpoint",
    description: "Call any Beggar Bot path (600+ routes) at $0.02 USDC via x402. Pass path and optional query.",
    schema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Path or URL, e.g. /v1/stablepeg" },
        query: { type: "object", description: "Optional query parameters" },
      },
      required: ["path"],
    },
    invoke: async (args) => pack(await paidRequest(args.path, { ...common, method: "GET", query: args.query })),
  }));
  return tools;
}

function pack(result) {
  return JSON.stringify({ ok: result.ok, status: result.status, data: result.data, tx: result.payment?.transaction || null });
}

function makeTool({ name, description, schema, invoke }) {
  async function fn(args) {
    return invoke(args);
  }
  return { name, description, schema, invoke: fn, func: fn, call: fn };
}

export function beggarBotLangChainTools(opts) {
  return beggarBotTools(opts);
}
