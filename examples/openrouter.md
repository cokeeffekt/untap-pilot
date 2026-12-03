# OpenRouter

One key for models from many vendors. Get one at [openrouter.ai](https://openrouter.ai).

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=openrouter OPENROUTER_API_KEY=sk-or-... MODEL=<vendor/model> node templates/js/agent.js
```

`MODEL` is the model's OpenRouter id, written `vendor/model`. Pick one listed as supporting
**tools**. Good for trying several models against each other.
