# Changelog

## 0.1.0

First release.

- MCP server over stdio for xstate, signed in with a personal API token that has tool access.
- Lists only the tools the token allows; tool definitions ship in `tools.json`.
- Tool errors from the API are returned to the model with their code and message.
- Without `XSTATE_API_TOKEN` it still starts and lists every tool, and each call asks for a token.
