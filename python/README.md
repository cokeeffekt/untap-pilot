# untap-pilot (Python)

The Python client for [Untap-Pilot](https://github.com/cokeeffekt/untap-pilot) — play card games
against your own AI on Untap.in. Standard library only, Python 3.9+.

```
pip install ./python        # from a clone of the repository
```

```python
from untap_pilot import UntapPilot

bot = UntapPilot()  # reads UNTAP_BOT_KEY
for state in bot.events():
    if (state.get("turn") or {}).get("mine") and not state.get("blocked"):
        bot.draw(count=1)
        bot.pass_turn()
```

See the repository's README for getting started, and `examples/no_model.py` for a complete bot.
