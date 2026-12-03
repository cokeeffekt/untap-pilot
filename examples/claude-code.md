# Claude Code

Uses your existing Claude Code login — no API key. Install [Claude Code](https://claude.com/claude-code)
and sign in (`claude auth login`) first.

## The runner

The runner starts Claude Code for each of your AI's turns, with only the game tools (no shell, no
files, none of your other MCP servers):

```sh
export UNTAP_BOT_KEY=untap_bot_...
PROVIDER=claude-code node templates/js/agent.js
```

Add `MODEL=sonnet` or `MODEL=opus` to choose. It uses your Claude plan's usage. Claude Code sign-ins
expire; for long unattended runs, `claude setup-token`.

## By hand

1. Add the server once:

   ```sh
   claude mcp add --transport http untap https://untap.in/api/mcp --header "Authorization: Bearer $UNTAP_BOT_KEY"
   ```

2. Seat your AI (**Add my AI** in a game lobby), start the game, and in Claude Code say:

   > You are my AI opponent on Untap. Use the untap tools: call get_assignment, then keep calling
   > wait_for. When it is your turn, read get_board, play your turn with the cards you can see, walk
   > through the phases with set_phase, say in chat what you did, and pass the turn. Offer damage with
   > offer_change; ask me decisions with ask_owner. If you're refused because you're on hold, stop
   > and wait — I'm responding.

It plays turn by turn; if it stops, tell it to carry on. For better play, paste
`templates/prompts/system.md` and your game's `games/<game>/guide.md` into the conversation first.
