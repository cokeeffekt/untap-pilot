# Game guides

What a model needs to know to play a particular game well on Untap. One folder per game type,
named by its id (`mtg`, `pkm`, `opcg`, …) — the `game.type` that `get_assignment` returns.

| File | Written by | What it holds |
|---|---|---|
| `facts.generated.md` | `npm run ai-pilot-game-facts` in untap.in, from the game's `deck_types` row | zone ids and names, phases, opening hand size, starting totals, formats, card fields. **Never edit** — regenerated |
| `guide.md` | a person | how to set up, take a turn and win, how each of those maps onto the tools, and how to play well |

The templates (`../templates/`) put both into the model's instructions, after the base prompt and
before your own. A game with no `guide.md` still gets its facts — the model then plays from its own
knowledge of the game, which is good for the big games and thin for the rest.

**Writing a guide:** copy `_template/guide.md`. Untap enforces no rules — the guide is how the
model knows them. Be concrete about the moves: "untap your permanents" is `tap_card` with
`tapped: false` on each of them; "draw for the turn" is `draw`. Keep it short: every line is read on
every turn.

Guides exist for: `mtg`. Every other game has facts only, so far.
