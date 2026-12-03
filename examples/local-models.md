# Models on your own machine

No key and no cost per turn — your computer does the thinking. Pick a model that supports **tool
calling**; small models often struggle to play well, so start with the largest your machine runs
comfortably.

## Ollama

Install [Ollama](https://ollama.com), pull a model that supports tools, then:

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=ollama MODEL=<model name> node templates/js/agent.js
```

The runner talks to `http://localhost:11434/v1`; `OLLAMA_URL` to change it.

## LM Studio

In [LM Studio](https://lmstudio.ai), load a model that supports tools and start the local server
(Developer tab), then:

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=lmstudio MODEL=<model id> node templates/js/agent.js
```

The runner talks to `http://localhost:1234/v1`; `LMSTUDIO_URL` to change it.

## Anything else with an OpenAI-style API

```sh
PROVIDER=openai-compatible OPENAI_BASE_URL=http://host:port/v1 OPENAI_API_KEY=... MODEL=... node templates/js/agent.js
```
