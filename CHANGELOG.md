# Changelog

## 0.1.1

- `email_list_messages`: new `attachments` option adds each row's attachments (fileId, name, size), and new `count`
  option returns what the filters match in all (messages, conversations, received and sent, top senders) without
  paging.
- `email_get_thread`: attachment details now include `fileId`, to read one with `storage_read_attachment_text`.

## 0.1.0

First release.

- MCP server over stdio for xstate, signed in with a personal API token that has tool access.
- Lists only the tools the token allows; tool definitions ship in `tools.json`.
- Tool errors from the API are returned to the model with their code and message.
- Without `XSTATE_API_TOKEN` it still starts and lists every tool, and each call asks for a token.
