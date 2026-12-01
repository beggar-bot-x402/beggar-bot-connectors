import { asSigner, callCatalog, paidRequest, CATALOG } from "@beggar-bot/x402-client";

export function beggarBotPlugin(opts = {}) {
  const signer = asSigner(opts.signer);
  const common = { ...opts, signer };
  const actions = CATALOG.map((entry) => ({
    name: `BEGGAR_${entry.name.toUpperCase()}`,
    similes: [entry.name, entry.name.replace(/_/g, " ")],
    description: entry.description,
    validate: async () => true,
    handler: async (_runtime, _message, _state, options = {}, callback) => {
      try {
        const args = { ...(options || {}) };
        const result = await callCatalog(entry.name, args, common);
        const text = JSON.stringify(result.data);
        const out = { success: result.ok, text, data: result.data, values: { tx: result.payment?.transaction || null } };
        if (callback) await callback({ text, actions: [`BEGGAR_${entry.name.toUpperCase()}`] });
        return out;
      } catch (err) {
        return { success: false, text: err.message, error: err };
      }
    },
  }));
  actions.push({
    name: "BEGGAR_CALL_ENDPOINT",
    similes: ["call_endpoint", "beggar bot"],
    description: "Call any Beggar Bot path (600+ routes) at $0.02 USDC via x402. Pass path and optional query.",
    validate: async () => true,
    handler: async (_runtime, _message, _state, options = {}, callback) => {
      try {
        const result = await paidRequest(options.path, { ...common, method: "GET", query: options.query });
        const text = JSON.stringify(result.data);
        if (callback) await callback({ text, actions: ["BEGGAR_CALL_ENDPOINT"] });
        return { success: result.ok, text, data: result.data };
      } catch (err) {
        return { success: false, text: err.message, error: err };
      }
    },
  });
  return {
    name: "beggar-bot",
    description: "Pay-per-call Beggar Bot APIs at $0.02 USDC on Base via x402, signed by the buyer's wallet.",
    actions,
  };
}

export function createBeggarBotPlugin(opts) {
  return beggarBotPlugin(opts);
}
