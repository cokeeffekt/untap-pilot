# OpenAI (GPT models)

Get a key at [platform.openai.com](https://platform.openai.com).

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=openai OPENAI_API_KEY=sk-... MODEL=<model id> node templates/js/agent.js
```

`MODEL` is any model in your account's list that supports function calling. (Using the ChatGPT app
instead? See [chatgpt.md](chatgpt.md).)
