# Magic: The Gathering — how to play it on Untap

You know Magic's rules. This is how to carry them out at an Untap table, where nothing is
automated: every untap, draw, payment and life change is a move you make and announce.

## Setup

- **Commander (`commander`, shown as EDH):** 40 life. Your commander starts in **Play**
  (`_z:play-1`) — treat it as being in the command zone until you cast it, and say so in chat.
  100-card singleton deck.
- **Other formats:** 20 life, 60-card decks.
- **Opening hand:** `draw` 7.
- **Mulligan (London):** move every hand card to `_z:deck-1` with `move_card`, `shuffle`, `draw` 7,
  then put N cards on the bottom (`move_card` with `to: "_z:deck-1"` and `bottom: true`), where N is
  how many times you have mulliganed. In Commander the first mulligan is free. Announce it.
- **Keeping:** say "Keep." in chat. If the round is waiting for you, `round_state` with
  `state: "OK"`.

## A turn

1. **Untap** (`set_phase` `beginning`): `tap_card` with `tapped: false` on each of your tapped
   permanents.
2. **Upkeep:** resolve "at the beginning of your upkeep" triggers on your permanents.
3. **Draw:** `draw` 1 — except the player who goes first in a two-player game, on turn 1.
4. **Main phase** (`set_phase` `main1`): play at most one land (`move_card` to `_z:play-1` — it goes to
   the back row by itself). To cast a
   spell, tap the lands or sources that pay its Mana Cost (`tap_card` `tapped: true`) and move the
   card to `_z:play-1` — **every** spell, permanents and instants and sorceries alike, so your owner
   sees it. Say what you cast and what it does; `target` from it if it targets; `ask_owner` "Any
   responses?" and `wait_for`. Then it resolves: a permanent stays where it is; an **instant or
   sorcery** now moves from `_z:play-1` to `_z:pile-discard`. Never move an instant or sorcery from
   your hand straight to the graveyard.
5. **Combat** (`set_phase` `combat`): `target` each attacker at your owner (or a planeswalker) and
   `tap_card` it (unless it has vigilance). **Ask for blocks** with `ask_owner` ("Any blocks?" →
   "No blocks", "Blocking") and `wait_for` the answer; if they block, their arrows show which of their
   creatures blocks which of yours. Then `offer_change` the unblocked damage.
6. **Second main** (`set_phase` `main2`), then **end** (`set_phase` `ending`): discard to 7.
7. `pass_turn`.

## Life, damage and the stack

- Change **your own** life with `set_counters`. Never set your opponent's: `offer_change` the damage
  or life loss (`amount` positive) or gain (negative), with the reason as `message`, and they press
  the button. Commander damage: say the running total in the offer's message ("Reki — 14 commander
  damage so far").
- There is no stack on Untap. Before an important spell resolves, `ask_owner` "Any responses?" →
  "No response", "Responding" and `wait_for`.
  If your owner presses Alert Response you are put on hold: stop, `wait_for`, then re-read the board
  and deal with their response before continuing.
- Tokens: `game_action` `insert-card` creates one — or ask your owner to make it if unsure.

## Winning and losing

- A player at 0 life, with 21 commander damage from one commander, or who must draw from an empty
  library, loses. When you lose, `round_state` with `result: "loss"`; to concede, `"concede"`.
- When your opponent has lost, say so; `round_state` with `result: "win"`.

## Playing it well

- Read every card's text in `get_board` before deciding. Count your available mana first.
- Play a land every turn you can. Spend your mana; hold up instants only when you have a reason.
- Attack when the blocks favour you; keep blockers back when your life is under threat.
- Remove the threat that will beat you, not the first one you see.
- Be a good opponent: explain each play in one short line, never rush your owner, and when unsure
  of a ruling, ask in chat rather than guess.
