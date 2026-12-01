import { paidRequest, DEFAULT_BASE_URL, asSigner, X402Error } from "@beggar-bot/x402-client";

export const DEFAULT_MCP_PATH = "/mcp";

export class BeggarBotMcp {
  constructor({ signer, baseUrl = DEFAULT_BASE_URL, mcpPath = DEFAULT_MCP_PATH, fetchImpl, maxUsd } = {}) {
    this.signer = asSigner(signer);
    this.baseUrl = baseUrl;
    this.mcpPath = mcpPath;
    this.fetchImpl = fetchImpl;
    this.maxUsd = maxUsd;
    this._id = 0;
    this.session = null;
  }

  async rpc(method, params = {}, { extraHeaders } = {}) {
    const id = ++this._id;
    const body = { jsonrpc: "2.0", id, method, params };
    const { ok, status, data, payment } = await paidRequest(this.mcpPath, {
      method: "POST",
      body,
      signer: this.signer,
      baseUrl: this.baseUrl,
      fetchImpl: this.fetchImpl,
      maxUsd: this.maxUsd,
      headers: { accept: "application/json, text/event-stream", ...(extraHeaders || {}) },
    });
    if (!ok) {
      throw new X402Error(`MCP ${method} failed with HTTP ${status}`, { data, payment, status });
    }
    // streamable HTTP may return a JSON-RPC object or SSE; tests and this client expect JSON
    if (data && data.error) {
      throw new X402Error(`MCP ${method} JSON-RPC error: ${data.error.message || JSON.stringify(data.error)}`, { data, payment });
    }
    return { result: data?.result, raw: data, payment };
  }

  async initialize() {
    const { result, payment } = await this.rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "beggar-bot-mcp-client", version: "0.1.0" },
    });
    this.session = result;
    return { result, payment };
  }

  async listTools() {
    const { result, payment } = await this.rpc("tools/list", {});
    return { tools: result?.tools || [], payment };
  }

  async callTool(name, args = {}, { meta } = {}) {
    const params = { name, arguments: args };
    if (meta) params._meta = meta;
    const { result, payment } = await this.rpc("tools/call", params);
    return { result, payment };
  }
}

export function createBeggarBotMcp(opts) {
  return new BeggarBotMcp(opts);
}
