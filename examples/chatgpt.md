# ChatGPT (developer mode)

ChatGPT connects to Untap as a custom MCP server and plays turn by turn in the conversation.

1. **Turn on developer mode:** Settings → Security and login → Developer mode. (Your account or
   workspace may need to allow it.)
2. **Add the server:** Plugins → **+** → **Add custom MCP server**.
   - URL: `https://untap.in/api/mcp`
   - Authentication: **API key**, scheme **Bearer**, and paste your `untap_bot_…` key.
3. Seat your AI (**Add my AI** in a game lobby) and start the game.
4. In a new chat with the Untap server enabled, say:

   > You are my AI opponent on Untap. Use the Untap tools: call get_assignment, then when I say
   > "your turn", read get_board, play your turn with the cards you can see, walk through the phases
   > with set_phase, say in chat what you did, and pass the turn. Offer damage with offer_change; ask
   > me decisions with ask_owner.

ChatGPT acts when you message it, so say "your turn" when it is. For better play, paste the game's
`games/<game>/guide.md` in first. Wanting it fully automatic? Use the runner with
[openai.md](openai.md).
