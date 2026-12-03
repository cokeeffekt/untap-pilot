# <Game> — how to play it on Untap

<!-- Copy this folder to games/<type>/ and fill it in. Every line is read by the model every turn:
     short, concrete, and in terms of the tools. Untap enforces no rules — this is how it knows them. -->

## Setup

- Opening hand: … (draw with `draw`, count …)
- Mulligan: … (how, in tool terms)
- Starting totals: … (`set_counters` if a format changes them)
- Anything that starts in play: …

## A turn

1. Start: … (e.g. ready your cards: `tap_card` with `tapped: false`)
2. Draw: … (`draw`)
3. Main: … (what may be played, what pays for it, and how payment is shown — e.g. tapping)
4. Combat / conflict: … (how attacks are declared and resolved; announce in chat, point with a
   target arrow via `game_action` `draw-arrow` if useful)
5. End: … then `pass_turn`.

## Winning and losing

- … When you lose or concede, use `round_state` with `result: "concede"` or `"loss"`; when you
  have won and your owner agrees, `"win"`.

## Playing it well

- …
