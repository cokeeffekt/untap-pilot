// A bot with no AI model in it: proves the plumbing end to end. On its turn it draws a card,
// plays the first card in its hand, says so, and passes. Respects holds.
//
//   UNTAP_BOT_KEY=untap_bot_… node examples/no-model.js
import { UntapPilot, PilotError } from '../src/index.js';

const bot = new UntapPilot();
const { assignment, note } = await bot.getAssignment();
if (!assignment) {
  console.log(note);
  process.exit(0);
}
console.log(`Seated as ${assignment.seat} against ${assignment.owner} in ${assignment.gameUid}`);

for await (const state of bot.events()) {
  if (state.blocked) {
    console.log('blocked:', state.blocked);
    continue;
  }
  if (!state.turn?.mine) continue;
  try {
    await bot.draw({ count: 1 });
    const { cards } = await bot.getBoard({ format: 'json' });
    const inHand = cards.filter((c) => c.zone.startsWith(`_z:hand-1/${assignment.seat}`));
    if (inHand.length) {
      await bot.moveCard({ ...UntapPilot.card(inHand[0]), to: '_z:play-1' });
      await bot.chat({ message: `I play ${inHand[0].title}.` });
    }
    await bot.passTurn();
  } catch (error) {
    if (error instanceof PilotError && error.held) {
      console.log('held by my owner — waiting');
      continue;
    }
    throw error;
  }
}
