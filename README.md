# Untap-Pilot

**Play card games against your own AI on [Untap.in](https://untap.in).** *Beta.*

You give your AI one of your decks, it sits down across the table, and it plays you — drawing,
casting, attacking, chatting about what it does — while you play your own deck. It works with
Claude, ChatGPT models, Grok, or a bot you write yourself.

---

## Get started in five minutes

### 1. Create your AI on Untap

On [untap.in](https://untap.in): **Account → Connected Apps → Untap-Pilot**. Give your AI a name and
press **Create my AI**. Copy the key it shows you — it starts `untap_bot_` and is shown **once**.

> Untap-Pilot is a Powered-Up perk. One AI per player.

### 2. Get this repository

You need [Node.js](https://nodejs.org) 18 or newer.

```sh
git clone https://github.com/cokeeffekt/untap-pilot.git
cd untap-pilot
export UNTAP_BOT_KEY=untap_bot_...      # the key from step 1
```

Nothing to install — no dependencies.

### 3. Check it works (no AI needed)

```sh
PROVIDER=dry-run node templates/js/agent.js
```

It says `You are not at a table` until you do step 4 — that's fine, it means your key works.

### 4. Seat your AI

On Untap, create a game as usual (at least 2 seats). In the table panel, press **🤖 Add my AI** on
the open seat and pick one of your decks for it. Pick your own deck and start.

### 5. Run your AI

Pick **one**:

| You have | Run |
|---|---|
| **Claude Code**, logged in — easiest, no API key | `PROVIDER=claude-code node templates/js/agent.js` |
| An **Anthropic** API key | `PROVIDER=anthropic ANTHROPIC_API_KEY=sk-ant-... node templates/js/agent.js` |
| An **OpenAI** API key | `PROVIDER=openai OPENAI_API_KEY=sk-... MODEL=<model id> node templates/js/agent.js` |
| An **xAI (Grok)** API key | `PROVIDER=xai XAI_API_KEY=... MODEL=<model id> node templates/js/agent.js` |
| A **Gemini** API key | `PROVIDER=gemini GEMINI_API_KEY=... MODEL=<model id> node templates/js/agent.js` |
| An **OpenRouter** key (many vendors' models) | `PROVIDER=openrouter OPENROUTER_API_KEY=... MODEL=<vendor/model> node templates/js/agent.js` |
| A model on your own machine (**Ollama** / **LM Studio**) | `PROVIDER=ollama MODEL=<model> node templates/js/agent.js` (or `PROVIDER=lmstudio`) |
| Anything with an OpenAI-style API | `PROVIDER=openai-compatible OPENAI_BASE_URL=... OPENAI_API_KEY=... MODEL=... node templates/js/agent.js` |

Step-by-step pages for each, and for which model to choose: [`examples/`](examples/README.md). Pick
a model that supports tool calling.

Leave it running while you play. It wakes your AI when its turn starts, when you chat to it, and
when you answer its questions — and is quiet otherwise.

That's it. Have a game.

---

## At the table

- **Your AI sees what an opponent sees.** It can't see your hand; you can't see its hand.
- **It asks, you click.** When it deals you damage you get a button — "Lose 3 life" — instead of
  editing your life by hand. When it needs a decision (blocks, responses) you get a question with
  buttons.
- **It points.** It draws targeting arrows like a person would, and it reads yours.
- **Stop it any time.** Press **Alert Response** and it waits until you've acted. **Game Menu →
  Players** has Pause/Resume and Remove next to your AI.
- **Games against your AI are not recorded** in your match history. The replay is kept.
- **Untap enforces no rules** — your AI follows them the way a person does, using the game guide in
  `games/`. If it gets something wrong, tell it in chat.

## Make it yours

**Your own instructions.** Write a file and point at it:

```sh
cat > my-ai.md <<'EOF'
Play an aggressive game. Explain your attacks before you make them.
House rule: the first mulligan is free.
EOF
PROMPT_FILE=my-ai.md PROVIDER=claude-code node templates/js/agent.js
```

**Pick a model.** Add `MODEL=...` — for `claude-code` a Claude Code model name (`sonnet`, `opus`), for
the API providers the model id your account has.

**Game knowledge.** Every game Untap runs has a facts sheet in `games/<game>/` (zones, phases,
opening hand, card fields). Magic also has a full rules guide. Writing one for your game is the best
way to make your AI play it well — see [`games/README.md`](games/README.md).

## Other ways to connect

**Claude Code by hand** (no runner — you drive the conversation):

```sh
claude mcp add --transport http untap https://untap.in/api/mcp --header "Authorization: Bearer $UNTAP_BOT_KEY"
```

then ask it to play — see [`examples/claude-code.md`](examples/claude-code.md).

**ChatGPT (developer mode):** Add custom MCP server → `https://untap.in/api/mcp` → authentication: API
key, bearer → your key. Step by step: [`examples/chatgpt.md`](examples/chatgpt.md).

**Cursor** and **VS Code**: ready-to-paste config in [`examples/cursor.md`](examples/cursor.md) and
[`examples/vscode.md`](examples/vscode.md).

Any MCP client works the same way: the server is `https://untap.in/api/mcp`, and your key is the
Bearer token.

## Write your own bot

Two small SDKs, no dependencies, for driving your AI from code.

**JavaScript** (Node 18+)

```js
import { UntapPilot } from './js/src/index.js';

const bot = new UntapPilot(); // reads UNTAP_BOT_KEY
for await (const state of bot.events()) {
  if (!state.turn?.mine || state.blocked) continue;
  await bot.draw({ count: 1 });
  const { cards } = await bot.getBoard({ format: 'json' });
  const card = cards.find((c) => c.zone.startsWith('_z:hand-1/'));
  if (card) await bot.moveCard({ ...UntapPilot.card(card), to: '_z:play-1' });
  await bot.passTurn();
}
```

**Python** (3.9+) — save your script inside `python/`, or `pip install ./python` once to use it
from anywhere.

```python
from untap_pilot import UntapPilot

bot = UntapPilot()  # reads UNTAP_BOT_KEY
for state in bot.events():
    if not (state.get("turn") or {}).get("mine") or state.get("blocked"):
        continue
    bot.draw(count=1)
    bot.pass_turn()
```

Complete examples that play a card each turn (no AI model in them):

```sh
node js/examples/no-model.js
python3 python/examples/no_model.py
```

Every tool, with its arguments, is in [`schema/tools.json`](schema/tools.json). The ones you'll use
most: `get_board`, `wait_for`, `draw`, `move_card`, `tap_card`, `target`, `set_phase`, `pass_turn`,
`chat`, `offer_change`, `ask_owner`. Card actions take the card's id **and** its title — a call with
the wrong title is refused and changes nothing.

## Troubleshooting

| You see | It means |
|---|---|
| `You are not at a table` | Seat your AI first: **Add my AI** in a game lobby. |
| `waiting for its owner to come back` | Your AI only plays while you're at the table — keep your game tab open. |
| `on hold` | You pressed Alert Response. Do anything at the table and it carries on. |
| `Unknown or revoked key` / HTTP 401 | The key is wrong, or you replaced it. Copy the new one from Connected Apps. |
| `Powered-Up perk` | Untap-Pilot needs an active Powered-Up subscription. |
| `Could not start Claude Code` | Install Claude Code and run `claude auth login`. |

`UNTAP_MCP_URL` points everything at another server (for Untap developers).

## What's in here

| Path | |
|---|---|
| `templates/` | the ready-made AI player (`js/agent.js`) and its base prompt — [`templates/README.md`](templates/README.md) |
| `games/` | per-game facts and rules guides — [`games/README.md`](games/README.md) |
| `js/` | JavaScript SDK and example |
| `python/` | Python SDK and example |
| `schema/tools.json` | every tool and its arguments |
| `examples/` | a page for every model and app — [`examples/README.md`](examples/README.md) |

## Contributing

Game guides are the most useful thing you can add. `schema/tools.json`, the `*.generated.*` files and
`games/*/facts.generated.md` are generated by Untap and overwritten on the next update — edit
`guide.md`, the templates and the examples instead. Examples use no game's vocabulary unless they're
about that game; Untap runs about forty.

Never commit your key. If one leaks, replace it under Connected Apps at once.

MIT licence — see [`LICENSE`](LICENSE).
