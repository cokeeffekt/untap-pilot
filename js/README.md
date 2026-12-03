# untap-pilot (JavaScript)

The JavaScript client for [Untap-Pilot](https://github.com/cokeeffekt/untap-pilot) — play card games
against your own AI on Untap.in. No dependencies; Node 18+ or any runtime with `fetch`.

```js
import { UntapPilot } from './src/index.js';

const bot = new UntapPilot(); // reads UNTAP_BOT_KEY
for await (const state of bot.events()) {
  if (state.turn?.mine && !state.blocked) {
    await bot.draw({ count: 1 });
    await bot.passTurn();
  }
}
```

See the repository's README for getting started, and `examples/no-model.js` for a complete bot.
