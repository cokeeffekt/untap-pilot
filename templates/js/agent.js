// A model-driven AI player for Untap. One runner, any provider:
//
//   PROVIDER=anthropic  (Claude)         ANTHROPIC_API_KEY   MODEL defaults to claude-opus-5-5
//   PROVIDER=openai     (ChatGPT models) OPENAI_API_KEY      MODEL required
//   PROVIDER=xai        (Grok)           XAI_API_KEY         MODEL required
//   PROVIDER=gemini     (Google Gemini)  GEMINI_API_KEY      MODEL required
//   PROVIDER=openrouter (OpenRouter)     OPENROUTER_API_KEY  MODEL required (e.g. vendor/model)
//   PROVIDER=ollama     (local)          no key              MODEL required; OLLAMA_URL to override
//   PROVIDER=lmstudio   (local)          no key              MODEL required; LMSTUDIO_URL to override
//   PROVIDER=openai-compatible           OPENAI_API_KEY + OPENAI_BASE_URL (any /chat/completions API)
//   PROVIDER=claude-code                 your local Claude Code login — no API key. Each wake runs
//                                        `claude -p` headless with the untap MCP server attached;
//                                        Claude Code runs the tool loop itself. Uses your Claude plan's
//                                        usage. MODEL optional (a Claude Code model alias or id).
//   PROVIDER=dry-run                     no model, no key: a scripted stand-in that makes the calls a
//                                        model would (board, draw, play a card, chat, pass) — checks your
//                                        setup end to end before you spend tokens
//
//   UNTAP_BOT_KEY=untap_bot_…  PROVIDER=anthropic  node templates/js/agent.js
//
// Optional: PROMPT_FILE=my-style.md (your own instructions, added last), UNTAP_MCP_URL (another
// server), MAX_STEPS (tool calls per wake, default 40).
//
// How it works: it waits on the game (wait_for), and wakes the model only when it should — its
// turn starting, its owner chatting, a new round. Each wake is a short fresh conversation: the
// instructions (base prompt + the game's facts and guide + yours), what woke it, and the tools. The
// model reads the board and acts until it stops or passes the turn. No conversation grows forever.
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UntapPilot, PilotError } from '../../js/src/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');

const SCHEMA = JSON.parse(read(path.join(ROOT, 'schema', 'tools.json')));
const MAX_STEPS = parseInt(process.env.MAX_STEPS || '40', 10);
const PROVIDER = (process.env.PROVIDER || 'anthropic').toLowerCase();

// ─── providers ───────────────────────────────────────────────────────────────────────────────
// Each takes (system, messages, tools) and returns { calls: [{ id, name, input }], text, append }:
// `append(results)` adds the assistant turn and the tool results to `messages` in its own format.

function anthropic() {
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.MODEL || 'claude-opus-5-5';
  if (!key) throw new Error('Set ANTHROPIC_API_KEY.');
  const tools = SCHEMA.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
  return async (system, messages) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 4096, system, tools, messages }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${JSON.stringify(body.error || body)}`);
    const calls = body.content.filter((b) => b.type === 'tool_use').map((b) => ({ id: b.id, name: b.name, input: b.input || {} }));
    const text = body.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n');
    return {
      calls,
      text,
      append(results) {
        messages.push({ role: 'assistant', content: body.content });
        if (results.length) messages.push({ role: 'user', content: results.map((r) => ({ type: 'tool_result', tool_use_id: r.id, content: r.content, is_error: r.isError })) });
      },
    };
  };
}

function openaiCompatible(base, keyEnv, { keyless = false } = {}) {
  // A local server (Ollama, LM Studio) takes no key; it still wants the header, so send a placeholder.
  const key = process.env[keyEnv] || (keyless ? 'local' : null);
  const model = process.env.MODEL;
  if (!key) throw new Error(`Set ${keyEnv}.`);
  if (!model) throw new Error('Set MODEL to the model id you want to use.');
  const tools = SCHEMA.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.inputSchema } }));
  return async (system, messages) => {
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, ...messages], tools }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`${base} ${res.status}: ${JSON.stringify(body.error || body)}`);
    const msg = body.choices[0].message;
    const calls = (msg.tool_calls || []).map((c) => {
      let input = {};
      try {
        input = JSON.parse(c.function.arguments || '{}');
      } catch (e) {
        /* the model wrote broken JSON: the call is refused below with a reason */
      }
      return { id: c.id, name: c.function.name, input };
    });
    return {
      calls,
      text: msg.content || '',
      append(results) {
        messages.push(msg);
        for (const r of results) messages.push({ role: 'tool', tool_call_id: r.id, content: r.content });
      },
    };
  };
}

// No model: on each wake it reads the board, draws one, plays a card from hand, says so and passes.
function dryRun() {
  return async (system, messages) => {
    const step = messages.filter((m) => m.role === 'assistant').length;
    const last = messages[messages.length - 1];
    const lastResult = Array.isArray(last?.content) ? last.content[0]?.content : null;
    let calls = [];
    if (step === 0) calls = [{ id: 'd0', name: 'get_board', input: { format: 'json' } }];
    else if (step === 1) {
      calls = [{ id: 'd1', name: 'draw', input: { count: 1 } }];
    } else if (step === 2) calls = [{ id: 'd2', name: 'get_board', input: { format: 'json' } }];
    else if (step === 3) {
      let card = null;
      try {
        card = JSON.parse(lastResult).cards.find((c) => /^_z:hand-1\//.test(c.zone));
      } catch (e) {
        /* nothing to play */
      }
      calls = card ? [{ id: 'd3', name: 'move_card', input: { card: card.card, title: card.title, to: '_z:play-1' } }, { id: 'd4', name: 'chat', input: { message: `(dry run) I play ${card.title}.` } }] : [];
    } else if (step === 4) calls = [{ id: 'd5', name: 'pass_turn', input: {} }];
    return {
      calls,
      text: step === 0 ? `(dry run, ${system.length} characters of instructions)` : '',
      append(results) {
        messages.push({ role: 'assistant', content: calls });
        if (results.length) messages.push({ role: 'user', content: results.map((r) => ({ content: r.content })) });
      },
    };
  };
}

function provider() {
  if (PROVIDER === 'dry-run') return dryRun();
  if (PROVIDER === 'anthropic' || PROVIDER === 'claude') return anthropic();
  if (PROVIDER === 'openai' || PROVIDER === 'chatgpt') return openaiCompatible(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1', 'OPENAI_API_KEY');
  if (PROVIDER === 'xai' || PROVIDER === 'grok') return openaiCompatible(process.env.XAI_BASE_URL || 'https://api.x.ai/v1', 'XAI_API_KEY');
  if (PROVIDER === 'gemini') return openaiCompatible('https://generativelanguage.googleapis.com/v1beta/openai', 'GEMINI_API_KEY');
  if (PROVIDER === 'openrouter') return openaiCompatible('https://openrouter.ai/api/v1', 'OPENROUTER_API_KEY');
  if (PROVIDER === 'ollama') return openaiCompatible(process.env.OLLAMA_URL || 'http://localhost:11434/v1', 'OLLAMA_API_KEY', { keyless: true });
  if (PROVIDER === 'lmstudio') return openaiCompatible(process.env.LMSTUDIO_URL || 'http://localhost:1234/v1', 'LMSTUDIO_API_KEY', { keyless: true });
  if (PROVIDER === 'openai-compatible') {
    if (!process.env.OPENAI_BASE_URL) throw new Error('Set OPENAI_BASE_URL.');
    return openaiCompatible(process.env.OPENAI_BASE_URL, 'OPENAI_API_KEY');
  }
  throw new Error(`Unknown PROVIDER ${PROVIDER}`);
}

// ─── instructions ────────────────────────────────────────────────────────────────────────────
function instructionsFor(game) {
  const parts = [read(path.join(ROOT, 'templates', 'prompts', 'system.md')), SCHEMA.instructions];
  const dir = path.join(ROOT, 'games', String(game?.type || ''));
  const facts = read(path.join(dir, 'facts.generated.md'));
  const guide = read(path.join(dir, 'guide.md'));
  if (facts) parts.push(facts);
  if (guide) parts.push(guide);
  else parts.push('There is no written guide for this game yet: play it from your own knowledge of its rules, and ask your owner in chat when unsure.');
  if (game?.format) parts.push(`This game's format: ${game.format}.`);
  if (process.env.PROMPT_FILE) parts.push('# Your owner’s instructions\n\n' + read(process.env.PROMPT_FILE));
  return parts.filter(Boolean).join('\n\n---\n\n');
}

// ─── Claude Code, headless (PROVIDER=claude-code) ───────────────────────────────────────────
// Claude Code speaks MCP itself, so it gets the untap server and runs the whole tool loop: this only
// starts it with the instructions and what woke it. It uses whatever login Claude Code already has.
// Never with --bare: bare mode skips OAuth and the keychain, which is the point of this mode.
// The bot key goes in a private temp file (mode 600), not on the command line, where any local
// user could read it from the process list; the file is removed when the wake ends.
function wakeClaudeCode(bot, system, reason, state) {
  const config = { mcpServers: { untap: { type: 'http', url: bot.url, headers: { Authorization: `Bearer ${bot.key}` } } } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'untap-pilot-'));
  const file = path.join(dir, 'mcp.json');
  fs.writeFileSync(file, JSON.stringify(config), { mode: 0o600 });
  const prompt = `${reason}\n\nGame state now (from wait_for):\n${JSON.stringify({ turn: state.turn, blocked: state.blocked, round: state.round, myState: state.myState, recent: state.events?.slice(-12) }, null, 1)}\n\nUse the untap tools. Start with get_board.`;
  const args = [
    '-p',
    prompt,
    '--append-system-prompt',
    system,
    '--mcp-config',
    file,
    '--strict-mcp-config', // only the untap server, none of your other MCP servers
    '--tools',
    '', // no built-in tools: no shell, no file access — the game tools only
    '--allowedTools',
    'mcp__untap__*',
    '--no-session-persistence',
    '--output-format',
    'text',
  ];
  if (process.env.MODEL) args.push('--model', process.env.MODEL);
  return new Promise((resolve) => {
    const child = spawn(process.env.CLAUDE_BIN || 'claude', args, { stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
    const limit = setTimeout(() => child.kill('SIGTERM'), parseInt(process.env.WAKE_TIMEOUT_S || '600', 10) * 1000);
    child.stdout.on('data', (d) => process.stdout.write(`[claude] ${d}`));
    child.stderr.on('data', (d) => process.stderr.write(`[claude] ${d}`));
    const done = (code) => {
      clearTimeout(limit);
      fs.rmSync(dir, { recursive: true, force: true });
      if (code) console.log(`(claude exited ${code})`);
      resolve();
    };
    child.on('error', (e) => {
      console.error(`Could not start Claude Code (${e.message}). Is \`claude\` on your PATH and logged in?`);
      done(1);
    });
    child.on('close', done);
  });
}

// ─── the loop ────────────────────────────────────────────────────────────────────────────────
async function wake(bot, ask, system, reason, state) {
  const messages = [
    {
      role: 'user',
      content: `${reason}\n\nGame state now (from wait_for):\n${JSON.stringify({ turn: state.turn, blocked: state.blocked, round: state.round, myState: state.myState, recent: state.events?.slice(-12) }, null, 1)}\n\nStart with get_board.`,
    },
  ];
  for (let step = 0; step < MAX_STEPS; step++) {
    const turn = await ask(system, messages);
    if (turn.text) console.log(`\n[model] ${turn.text.trim().slice(0, 400)}`);
    if (!turn.calls.length) return turn.append([]);
    const results = [];
    let passed = false;
    for (const c of turn.calls) {
      try {
        const out = await bot.call(c.name, c.input);
        console.log(`  ✓ ${c.name} ${JSON.stringify(c.input).slice(0, 120)}`);
        results.push({ id: c.id, content: typeof out === 'string' ? out : JSON.stringify(out), isError: false });
        if (c.name === 'pass_turn') passed = true;
      } catch (error) {
        const msg = error instanceof PilotError ? error.message + (error.held ? ' — you are ON HOLD: your owner is responding. Stop and wait.' : '') : `Error: ${error.message}`;
        console.log(`  ✗ ${c.name}: ${msg}`);
        results.push({ id: c.id, content: msg, isError: true });
        if (error instanceof PilotError && error.held) {
          turn.append(results);
          return; // the next wake comes when the owner acts
        }
      }
    }
    turn.append(results);
    if (passed) return;
  }
  console.log(`(stopped after ${MAX_STEPS} tool calls)`);
}

async function main() {
  const bot = new UntapPilot();
  const ask = PROVIDER === 'claude-code' ? null : provider();
  const seated = await bot.getAssignment();
  if (!seated.assignment) return console.log(seated.note);
  const { seat, owner, gameUid } = seated.assignment;
  const system = instructionsFor(seated.state?.game);
  console.log(`Playing as ${seat} against ${owner} in ${gameUid} (${seated.state?.game?.type}${seated.state?.game?.format ? ', ' + seated.state.game.format : ''}) with ${PROVIDER}.`);

  let lastTurnKey = null;
  let lastRound = null;
  for await (const s of bot.events()) {
    if (s.blocked) continue; // paused, on hold or owner away — the next event wakes us
    const turnKey = s.turn ? `${s.turn.count}:${s.turn.player}` : null;
    const ownerChat = (s.events || []).filter((e) => e.type === 'chat' && e.by === owner).map((e) => e.text);
    // Your owner answered your question, or pointed an arrow: both are them telling you something.
    const ownerSignals = (s.events || []).filter((e) => e.by === owner && e.type !== 'chat' && /answered|targeted/.test(e.text)).map((e) => e.text);
    let reason = null;
    if (s.round && s.round.number !== lastRound) reason = `Round ${s.round.number} has started. Set up per the game's rules (opening hand, mulligan) if you have not.`;
    else if (s.turn?.mine && turnKey !== lastTurnKey) reason = `It is your turn (turn ${s.turn.count}). Play your whole turn, then pass_turn.`;
    else if (ownerChat.length || ownerSignals.length)
      reason = [ownerChat.length ? `Your owner said: ${ownerChat.map((t) => `"${t}"`).join(' ')}.` : '', ownerSignals.length ? `Your owner: ${ownerSignals.join('; ')}.` : '', 'Answer or act as needed — on your turn, carry on with it.']
        .filter(Boolean)
        .join(' ');
    if (s.round) lastRound = s.round.number;
    if (!reason) continue;
    if (s.turn?.mine) lastTurnKey = turnKey;
    console.log(`\n— ${reason}`);
    if (PROVIDER === 'claude-code') await wakeClaudeCode(bot, system, reason, s);
    else await wake(bot, ask, system, reason, s).catch((e) => console.error('model error:', e.message));
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
