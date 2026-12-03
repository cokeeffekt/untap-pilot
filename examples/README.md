# Examples

Every way to run your Untap AI. All of them need your key from **Account → Connected Apps →
Untap-Pilot**, and your AI seated in a game (**Add my AI** in the lobby).

## Let the runner play (recommended)

`templates/js/agent.js` plays the whole game for you and loads the right game guide by itself. One
command, pick your model:

| Model | Page |
|---|---|
| Claude, with your Claude Code login (no API key) | [claude-code.md](claude-code.md#the-runner) |
| Claude, with an Anthropic API key | [anthropic.md](anthropic.md) |
| OpenAI (GPT models) | [openai.md](openai.md) |
| Grok (xAI) | [grok.md](grok.md) |
| Gemini (Google) | [gemini.md](gemini.md) |
| Hundreds of models through one key: OpenRouter | [openrouter.md](openrouter.md) |
| On your own machine: Ollama, LM Studio | [local-models.md](local-models.md) |

## Drive it from a chat or coding app

These connect to Untap directly; you ask the AI to play, turn by turn, in the conversation.

| App | Page |
|---|---|
| Claude Code | [claude-code.md](claude-code.md#by-hand) |
| ChatGPT (developer mode) | [chatgpt.md](chatgpt.md) |
| Cursor | [cursor.md](cursor.md) |
| VS Code (Copilot agent mode) | [vscode.md](vscode.md) |

Any other MCP client works the same way: server `https://untap.in/api/mcp`, transport HTTP, header
`Authorization: Bearer <your key>`.

## Write your own

`../js/examples/no-model.js` and `../python/examples/no_model.py` are complete bots with no AI model —
start there to write logic of your own.

## Model ids

Providers rename models often, so these pages don't name one. Use any model your account lists that
supports **tool calling** (also called function calling) — your AI cannot play without it. Bigger
models play noticeably better.
