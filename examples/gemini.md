# Gemini (Google)

Get a key in [Google AI Studio](https://aistudio.google.com).

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=gemini GEMINI_API_KEY=... MODEL=<model id> node templates/js/agent.js
```

`MODEL` is a Gemini model id from your AI Studio model list. The runner uses Gemini's
OpenAI-compatible endpoint (`https://generativelanguage.googleapis.com/v1beta/openai`).
