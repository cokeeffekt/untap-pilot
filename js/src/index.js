// untap-pilot — a thin client for the Untap AI pilot MCP server (POST /api/mcp).
// Zero dependencies: Node 18+ / any runtime with fetch. The tool methods are generated
// (tools.generated.js); this file is the transport, the error shape and the event loop.
import { toolMethods, SCHEMA_VERSION, TOOL_NAMES } from './tools.generated.js';

export { SCHEMA_VERSION, TOOL_NAMES };

const DEFAULT_URL = 'https://untap.in/api/mcp';

/** A tool the gateway refused. `interruptions` says what happened at the table meanwhile. */
export class PilotError extends Error {
  constructor(message, { interruptions = null, code = null } = {}) {
    super(message);
    this.name = 'PilotError';
    this.interruptions = interruptions;
    this.code = code;
    /** On hold: the owner is responding — stop, wait, re-read the board. */
    this.held = interruptions?.blocked === 'hold';
  }
}

export class UntapPilot {
  /**
   * @param {object} opts
   * @param {string} [opts.key]  the bot's key (default: env UNTAP_BOT_KEY). Never commit it.
   * @param {string} [opts.url]  the MCP endpoint (default: env UNTAP_MCP_URL or https://untap.in/api/mcp)
   */
  constructor({ key, url } = {}) {
    this.key = key || (typeof process !== 'undefined' ? process.env.UNTAP_BOT_KEY : undefined);
    this.url = url || (typeof process !== 'undefined' && process.env.UNTAP_MCP_URL) || DEFAULT_URL;
    if (!this.key) throw new Error('No key: pass { key } or set UNTAP_BOT_KEY.');
    this.nextId = 1;
    /** The latest interruption envelope any call returned. */
    this.lastInterruptions = null;
  }

  async rpc(method, params, { retries = 3 } = {}) {
    for (let attempt = 0; ; attempt++) {
      let res;
      try {
        res = await fetch(this.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${this.key}` },
          body: JSON.stringify({ jsonrpc: '2.0', id: this.nextId++, method, params }),
        });
      } catch (error) {
        if (attempt >= retries) throw error;
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      if (res.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      const body = await res.json().catch(() => null);
      if (!body) throw new PilotError(`HTTP ${res.status}`, { code: res.status });
      if (body.error) throw new PilotError(body.error.message, { code: body.error.code });
      return body.result;
    }
  }

  /** MCP handshake. Optional for this server, but polite, and it returns the instructions. */
  initialize() {
    return this.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'untap-pilot-js', version: '0.1.0' } });
  }

  /** Call a tool by name. Resolves to its result; throws PilotError if refused. */
  async call(name, args = {}) {
    const result = await this.rpc('tools/call', { name, arguments: args });
    const s = result.structuredContent || {};
    if (s.interruptions) this.lastInterruptions = s.interruptions;
    if (result.isError || s.ok === false) throw new PilotError(s.error || 'Refused', { interruptions: s.interruptions });
    return s.result;
  }

  /**
   * The bot's event loop: yields the game state every time something happens that it should react
   * to — its turn, its owner acting or chatting, a hold placed or lifted, a vote — by repeating the
   * bounded wait_for. Stop by breaking out of the loop.
   */
  async *events({ signal } = {}) {
    let since = 0;
    while (!signal?.aborted) {
      const s = await this.waitFor({ since, timeout_s: 8 });
      if (s.cursor) since = s.cursor;
      if (!s.still_waiting) yield s;
    }
  }

  /** Keeps a card's id and title together, so the title check on card tools is never forgotten. */
  static card(c) {
    return { card: c.card || c.guid, title: c.title };
  }
}

Object.assign(UntapPilot.prototype, toolMethods);
export default UntapPilot;
