"""untap-pilot — a thin client for the Untap AI pilot MCP server (POST /api/mcp).

Zero dependencies (standard library only). The tool methods are generated
(tools_generated.py); this file is the transport, the error shape and the event loop.
"""
import json
import os
import time
import urllib.error
import urllib.request
from typing import Any, Iterator, Optional

from .tools_generated import SCHEMA_VERSION, TOOL_NAMES, ToolMethods

__all__ = ["UntapPilot", "PilotError", "SCHEMA_VERSION", "TOOL_NAMES"]

DEFAULT_URL = "https://untap.in/api/mcp"


class PilotError(Exception):
    """A tool the gateway refused. `interruptions` says what happened at the table meanwhile."""

    def __init__(self, message: str, interruptions: Optional[dict] = None, code: Any = None):
        super().__init__(message)
        self.interruptions = interruptions
        self.code = code
        # On hold: the owner is responding — stop, wait, re-read the board.
        self.held = bool(interruptions and interruptions.get("blocked") == "hold")


class UntapPilot(ToolMethods):
    def __init__(self, key: Optional[str] = None, url: Optional[str] = None):
        """`key` defaults to env UNTAP_BOT_KEY (never commit it); `url` to env UNTAP_MCP_URL or untap.in."""
        self.key = key or os.environ.get("UNTAP_BOT_KEY")
        self.url = url or os.environ.get("UNTAP_MCP_URL") or DEFAULT_URL
        if not self.key:
            raise ValueError("No key: pass key= or set UNTAP_BOT_KEY.")
        self._next_id = 1
        self.last_interruptions: Optional[dict] = None

    def rpc(self, method: str, params: Optional[dict] = None, retries: int = 3) -> Any:
        body = json.dumps({"jsonrpc": "2.0", "id": self._next_id, "method": method, "params": params or {}}).encode()
        self._next_id += 1
        for attempt in range(retries + 1):
            req = urllib.request.Request(
                self.url,
                data=body,
                method="POST",
                headers={"Content-Type": "application/json", "Accept": "application/json", "Authorization": f"Bearer {self.key}"},
            )
            try:
                with urllib.request.urlopen(req, timeout=15) as res:
                    payload = json.loads(res.read() or b"null")
            except urllib.error.HTTPError as e:
                if e.code >= 500 and attempt < retries:
                    time.sleep(0.5 * 2**attempt)
                    continue
                try:
                    payload = json.loads(e.read() or b"null")
                except ValueError:
                    raise PilotError(f"HTTP {e.code}", code=e.code)
            except urllib.error.URLError:
                if attempt < retries:
                    time.sleep(0.5 * 2**attempt)
                    continue
                raise
            if not payload:
                raise PilotError("Empty reply")
            if payload.get("error"):
                raise PilotError(payload["error"].get("message", "Error"), code=payload["error"].get("code"))
            return payload.get("result")
        raise PilotError("Unreachable")

    def initialize(self) -> Any:
        """MCP handshake. Optional for this server, but polite, and it returns the instructions."""
        return self.rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "untap-pilot-py", "version": "0.1.0"}})

    def call(self, name: str, args: dict) -> Any:
        """Call a tool by name. Returns its result; raises PilotError if refused."""
        result = self.rpc("tools/call", {"name": name, "arguments": args or {}})
        s = result.get("structuredContent") or {}
        if s.get("interruptions"):
            self.last_interruptions = s["interruptions"]
        if result.get("isError") or s.get("ok") is False:
            raise PilotError(s.get("error") or "Refused", interruptions=s.get("interruptions"))
        return s.get("result")

    def events(self) -> Iterator[dict]:
        """The bot's event loop: yields the state whenever something happens it should react to
        (its turn, its owner acting or chatting, a hold placed or lifted, a vote), by repeating the
        bounded wait_for. Stop by breaking out of the loop."""
        since = 0
        while True:
            s = self.wait_for(since=since, timeout_s=8)
            if s.get("cursor"):
                since = s["cursor"]
            if not s.get("still_waiting"):
                yield s

    @staticmethod
    def card(c: dict) -> dict:
        """Keeps a card's id and title together, so the title check on card tools is never forgotten."""
        return {"card": c.get("card") or c.get("guid"), "title": c.get("title")}
