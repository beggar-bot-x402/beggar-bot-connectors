import { asSigner, callCatalog, paidRequest, CATALOG, jsonSchemaFor, DEFAULT_BASE_URL } from "@beggar-bot/x402-client";

export class BeggarBotActionProvider {
  constructor(opts = {}) {
    this.name = "beggar-bot";
    this.opts = opts;
    this.signer = opts.signer ? asSigner(opts.signer) : null;
  }

  supportsNetwork = (_network) => true;

  getActions(_walletProvider) {
    const signer = this.signer || walletSigner(this.opts, _walletProvider);
    const common = { ...this.opts, signer };
    const actions = CATALOG.map((entry) => ({
      name: entry.name,
      description: entry.description,
      schema: jsonSchemaFor(entry),
      invoke: async (args) => stringify(await callCatalog(entry.name, args, common)),
    }));
    actions.push({
      name: "call_endpoint",
      description:
        "Call any Beggar Bot path (600+ routes) at $0.02 USDC via x402. Pass path (e.g. /v1/stablepeg) and optional query object.",
      schema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Path or full URL, e.g. /v1/txstatus" },
          query: { type: "object", description: "Optional query parameters" },
        },
        required: ["path"],
      },
      invoke: async (args) => stringify(await paidRequest(args.path, { ...common, method: "GET", query: args.query })),
    });
    return actions;
  }
}

function walletSigner(opts, walletProvider) {
  if (opts.signer) return asSigner(opts.signer);
  if (walletProvider?.signTypedData && (walletProvider.address || walletProvider.getAddress)) {
    const address = walletProvider.address || (typeof walletProvider.getAddress === "function" ? walletProvider.getAddress() : null);
    return { address, signTypedData: (t) => walletProvider.signTypedData(t) };
  }
  throw new Error("beggarBotActionProvider needs a signer or an AgentKit wallet with signTypedData");
}

function stringify(result) {
  return JSON.stringify({ ok: result.ok, status: result.status, data: result.data, tx: result.payment?.transaction || null });
}

export function beggarBotActionProvider(opts) {
  return new BeggarBotActionProvider(opts);
}
