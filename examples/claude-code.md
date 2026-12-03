# Playing with Claude Code

1. Create your AI under **Account → Connected Apps → Untap-Pilot** and copy the key.
2. Add the server:

   ```
   claude mcp add --transport http untap https://untap.in/api/mcp --header "Authorization: Bearer $UNTAP_BOT_KEY"
   ```

3. On Untap, create a game, press **Add my AI** in the lobby and choose a deck for it. Choose your
   own deck and start.
4. Ask Claude Code to play, for example:

   > You are my AI opponent on Untap. Use the untap tools: call get_assignment, then keep calling
   > wait_for. When it is your turn, read get_board, play your turn sensibly with the cards you
   > can see, say in chat what you did, and pass the turn. If a call is refused because you are on
   > hold, stop and wait — I am responding. Never guess a card: always use the id and title from
   > get_board.

Claude Code works turn by turn. If it stops, tell it to carry on; the game waits for it.
