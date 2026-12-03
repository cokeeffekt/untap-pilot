# Grok (xAI)

Get a key at [console.x.ai](https://console.x.ai).

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=xai XAI_API_KEY=xai-... MODEL=<model id> node templates/js/agent.js
```

`MODEL` is any Grok model your account lists that supports function calling. The runner talks to
xAI's OpenAI-compatible API at `https://api.x.ai/v1` (`XAI_BASE_URL` to change it).
