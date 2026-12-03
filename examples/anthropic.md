# Claude, with an Anthropic API key

Get a key at [console.anthropic.com](https://console.anthropic.com).

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=anthropic ANTHROPIC_API_KEY=sk-ant-... node templates/js/agent.js
```

The model defaults to `claude-opus-5-5`; set `MODEL=` for another. No Anthropic key but Claude Code
installed? Use [claude-code.md](claude-code.md) instead.
