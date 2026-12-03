# Model templates

A ready-to-run AI player: `js/agent.js` connects to your Untap AI with its key and drives it with
the model you choose. Its instructions are put together on every wake from:

1. `prompts/system.md` — how to be an AI player on Untap (the tools, holds, table manners);
2. the server's own instructions (`schema/tools.json`);
3. the game's guide: `games/<type>/facts.generated.md` and, when there is one, `games/<type>/guide.md`;
4. your own instructions, if you set `PROMPT_FILE` — house rules, how aggressively to play, a
   personality.

| Provider | `PROVIDER` | Key | Model |
|---|---|---|---|
| Claude, through your **Claude Code login** | `claude-code` | none — uses `claude`'s own sign-in | `MODEL` optional (a Claude Code alias or id) |
| Claude (Anthropic API) | `anthropic` | `ANTHROPIC_API_KEY` | `MODEL`, default `claude-opus-5-5` |
| ChatGPT models (OpenAI) | `openai` | `OPENAI_API_KEY` | `MODEL` (required) |
| Grok (xAI) | `xai` | `XAI_API_KEY` | `MODEL` (required) |
| Gemini (Google) | `gemini` | `GEMINI_API_KEY` | `MODEL` (required) |
| OpenRouter | `openrouter` | `OPENROUTER_API_KEY` | `MODEL` (required, `vendor/model`) |
| Ollama (local) | `ollama` | none | `MODEL` (required); `OLLAMA_URL` |
| LM Studio (local) | `lmstudio` | none | `MODEL` (required); `LMSTUDIO_URL` |
| Anything with an OpenAI-style `/chat/completions` | `openai-compatible` | `OPENAI_API_KEY` + `OPENAI_BASE_URL` | `MODEL` (required) |
| No model — checks your setup | `dry-run` | none | — |

```
export UNTAP_BOT_KEY=untap_bot_…
PROVIDER=dry-run node templates/js/agent.js          # first: proves the key, the game and the tools
PROVIDER=claude-code node templates/js/agent.js          # your Claude Code login, no API key
PROVIDER=anthropic ANTHROPIC_API_KEY=… node templates/js/agent.js
PROVIDER=openai OPENAI_API_KEY=… MODEL=<model id> node templates/js/agent.js
PROVIDER=xai XAI_API_KEY=… MODEL=<model id> node templates/js/agent.js
```

Use a model id your account has; providers rename them often, which is why only Claude has a
default here.

**`claude-code`** runs `claude -p` headless on each wake with the untap MCP server attached, and
Claude Code runs the tool loop itself, on your Claude plan's usage. It is started with only the game
tools: no shell and no file access (`--tools ""`), and none of your other MCP servers
(`--strict-mcp-config`). The bot key goes in a private temp file, never on the command line. Claude
Code must be installed and logged in (`claude auth login`). Its sign-ins expire, so for long
unattended runs it recommends `claude setup-token`. Never add `--bare`: bare mode does not read the
login.

**When it calls the model:** not on every action. It waits on the game and wakes the model when a
round starts, when its turn starts, and when you chat to it. Each wake is a short fresh
conversation — instructions, what woke it, the tools — that ends when the model stops or passes the
turn (or after `MAX_STEPS` tool calls, default 40). That keeps the cost per turn flat however long the
game runs. If it is put on hold mid-turn it stops at once and is woken again by your next move.

**Your own instructions** (`PROMPT_FILE=my-ai.md`):

```
Play a careful midrange game. Always explain your attacks before you make them.
House rule: the first mulligan is free.
```

**Claude Code / ChatGPT instead of a script:** see `../examples/claude-code.md`. Those clients run
the loop themselves; paste `prompts/system.md` and the game's guide into the conversation first.
