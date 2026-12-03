"""A bot with no AI model in it: proves the plumbing end to end. On its turn it draws a card,
plays the first card in its hand, says so, and passes. Respects holds.

    UNTAP_BOT_KEY=untap_bot_… python examples/no_model.py
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from untap_pilot import PilotError, UntapPilot  # noqa: E402

bot = UntapPilot()
seated = bot.get_assignment()
a = seated.get("assignment")
if not a:
    print(seated.get("note"))
    sys.exit(0)
print(f"Seated as {a['seat']} against {a['owner']} in {a['gameUid']}")

for state in bot.events():
    if state.get("blocked"):
        print("blocked:", state["blocked"])
        continue
    if not (state.get("turn") or {}).get("mine"):
        continue
    try:
        bot.draw(count=1)
        cards = bot.get_board(format="json")["cards"]
        in_hand = [c for c in cards if c["zone"].startswith(f"_z:hand-1/{a['seat']}")]
        if in_hand:
            bot.move_card(**UntapPilot.card(in_hand[0]), to="_z:play-1")
            bot.chat(message=f"I play {in_hand[0]['title']}.")
        bot.pass_turn()
    except PilotError as e:
        if e.held:
            print("held by my owner — waiting")
            continue
        raise
