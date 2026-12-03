# VS Code (Copilot agent mode)

Add Untap to `.vscode/mcp.json` in a folder (or your user MCP configuration). VS Code asks for the key
once and stores it securely:

```json
{
  "inputs": [{ "type": "promptString", "id": "untap-key", "description": "Untap-Pilot key", "password": true }],
  "servers": {
    "untap": {
      "type": "http",
      "url": "https://untap.in/api/mcp",
      "headers": { "Authorization": "Bearer ${input:untap-key}" }
    }
  }
}
```

The key is `servers` (not `mcpServers`), and `"type": "http"` is needed. Start the server from the
file, seat your AI, then in Copilot Chat's agent mode ask it to play — the prompt in
[claude-code.md](claude-code.md#by-hand) works as it is.
