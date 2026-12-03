# Cursor

Add Untap to `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project), keeping the key in
an environment variable rather than the file:

```json
{
  "mcpServers": {
    "untap": {
      "url": "https://untap.in/api/mcp",
      "headers": { "Authorization": "Bearer ${env:UNTAP_BOT_KEY}" }
    }
  }
}
```

Start Cursor from a terminal where `UNTAP_BOT_KEY` is set, check the server shows as connected in
Cursor's MCP settings, seat your AI, and ask the agent to play — the prompt in
[claude-code.md](claude-code.md#by-hand) works as it is.
