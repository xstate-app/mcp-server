# xstate MCP server

[![npm](https://img.shields.io/npm/v/@xstate-app/mcp?label=npm)](https://www.npmjs.com/package/@xstate-app/mcp)
[![CI](https://github.com/xstate-app/mcp-server/actions/workflows/ci.yml/badge.svg)](https://github.com/xstate-app/mcp-server/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![xstate-app/mcp-server MCP server](https://glama.ai/mcp/servers/xstate-app/mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/xstate-app/mcp-server)

The official [MCP](https://modelcontextprotocol.io) server for [xstate](https://xstate.com), the business email
service. It gives an AI app (Claude, Claude Code, Cursor, VS Code with GitHub Copilot, Codex and others) tools to
work with your xstate email, calendar, files and contacts: search and read mail, write drafts, send when you allow it,
check and create calendar events, and search files. Access comes from a personal API token limited to the mailboxes
and actions you choose.

> **Not the state-machine library.** This is xstate the email service at [xstate.com](https://xstate.com). It is
> unrelated to [XState](https://github.com/statelyai/xstate), the JavaScript state-machine library by Stately.

## Two ways to connect

| | Hosted server | This package |
| - | - | - |
| Address | `https://mcp.xstate.com/mcp` | runs on your computer |
| Sign-in | Browser sign-in (OAuth) | A personal API token |
| Best for | Claude, ChatGPT, Cursor and other apps with a "connect" button | Scripts, servers, agents you run yourself, or when you want to read the code that runs |
| Setup | [xstate.com/docs/mcp](https://xstate.com/docs/mcp) | Below |

Both give the same tools with the same rules. Most people should use the hosted server.

### One-click install (hosted server)

These connect the hosted server. Each app sends you to xstate to sign in and choose what it may do.

| App | Install |
| - | - |
| Claude | [Open Connectors in Claude](https://claude.ai/customize/connectors), search for **xstate** and click **Connect** |
| ChatGPT | [Add xstate in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b05556d747c81919e24b60d51f7a046) and click **Connect** |
| Cursor | [Add xstate to Cursor](https://cursor.com/install-mcp?name=xstate&config=eyJ1cmwiOiJodHRwczovL21jcC54c3RhdGUuY29tL21jcCJ9) |
| VS Code (GitHub Copilot) | [Install xstate in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522xstate%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fmcp.xstate.com%252Fmcp%2522%257D) |

Any other app that supports remote MCP servers can use `https://mcp.xstate.com/mcp` with OAuth sign-in. More in
[xstate.com/docs/mcp](https://xstate.com/docs/mcp).

### Cursor plugin (now Grok Build)

This repository is also a plugin, `xstate-business-email`. It adds the hosted server and nothing else: no rules, hooks
or commands. After installing it, sign in to xstate when the app asks and choose what it may do. There is no token to
set. The plugin is [`.cursor-plugin/plugin.json`](./.cursor-plugin/plugin.json) and [`mcp.json`](./mcp.json).

To run this package instead, with a personal token, follow the quick start below.

## Quick start

1. In xstate, open **Settings → Apps and API → Personal tokens** and click **Create token**.
2. Under **What it's for**, choose **Use tools**. Pick the mailboxes and what the token may do. "Draft only" is the
   default for email: the app can write drafts, and you send them.
3. Copy the token. It starts with `xst_live_` and is shown once.
4. Add the server to your app, with the token in `XSTATE_API_TOKEN`:

### Claude Code

```bash
claude mcp add xstate --env XSTATE_API_TOKEN=xst_live_your_token -- npx -y @xstate-app/mcp
```

### Claude Desktop, Cursor

Claude Desktop: **Settings → Developer → Edit Config**. Cursor: `~/.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "xstate": {
      "command": "npx",
      "args": ["-y", "@xstate-app/mcp"],
      "env": { "XSTATE_API_TOKEN": "xst_live_your_token" }
    }
  }
}
```

### VS Code

`.vscode/mcp.json`. VS Code asks for the token and keeps it out of the file:

```json
{
  "inputs": [{ "type": "promptString", "id": "xstate-token", "description": "xstate API token", "password": true }],
  "servers": {
    "xstate": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@xstate-app/mcp"],
      "env": { "XSTATE_API_TOKEN": "${input:xstate-token}" }
    }
  }
}
```

### Codex

`~/.codex/config.toml`:

```toml
[mcp_servers.xstate]
command = "npx"
args = ["-y", "@xstate-app/mcp"]
env = { XSTATE_API_TOKEN = "xst_live_your_token" }
```

Needs Node.js 20 or later.

## Configuration

| Variable | | |
| - | - | - |
| `XSTATE_API_TOKEN` | required to use tools | A personal token created with **Use tools**. Without one the server starts, lists every tool, and answers each call by asking for a token. |
| `XSTATE_API_URL` | optional | The API to call. Default `https://api.xstate.com`. Must be `https://`; `http://` is accepted only for `localhost`. |

`npx -y @xstate-app/mcp --help` prints this, and `--version` the version.

## What a token can do

You choose it when you create the token, and it can't be changed afterwards. To change it, create a new token and
revoke the old one.

- **Mailboxes:** only the ones you pick. Mail in any other mailbox is out of reach, including through search.
- **Email:** Read only, Draft only (the default), or Draft and send.
- **Calendar, Storage, Contacts:** Off, Read, or Read and change.
- **Setup** (domains, mailboxes, aliases): off unless an owner or admin turns it on.

The server lists only the tools your token allows, so an app never sees a tool it can't use. A token acts as you
and can never do more than you can. Some things no token can do: create or see tokens, change members, billing,
keys or secrets.

## Tools

The tools in this version, from [`tools.json`](./tools.json). "Needs" is the lowest access level that includes the
tool.

<!-- tools:start (generated by scripts/readme-tools.mjs from tools.json; do not edit) -->

### Always

Every token with tool access has these.

| Tool | Needs | What it does |
| - | - | - |
| `auth_me` | always | The signed-in user and the organizations they belong to, with their role and member id in each. |
| `members_list` | always | Everyone in the organization: name, email, role (owner, admin or member) and status (invited or active). |
| `storage_list_members` | always | People in the organization, with their member id, to share files with. |

### Email

Read only, Draft only or Draft and send.

| Tool | Needs | What it does |
| - | - | - |
| `email_list_mailboxes` | read only | List the mailboxes in the organization that you can see, optionally only one domain or kind. |
| `email_get_mailbox` | read only | Get one mailbox: its address, aliases, kind, display name and quota. |
| `email_list_folders` | read only | List the folders (Inbox, Sent, Drafts, Archive, Junk, Trash and custom ones) with unread and total counts, for one mailbox or every mailbox in the organization whose mail you can read. |
| `email_list_messages` | read only | List conversations, newest first, one row per conversation (its newest matching message, with threadSize): one mailbox, or every mailbox you can read when mailboxId is omitted. |
| `email_search` | read only | Find mail by meaning: the passages of messages and their attachments (PDF, text, CSV, Markdown, JSON; any language) that best answer a question, across every mailbox you can read, or one with mailboxId. |
| `email_get_thread` | read only | Get every message in a conversation, oldest first, with plain-text and HTML bodies and attachment details (blobId, name, type, size, and fileId to read one with storage_read_attachment_text). |
| `email_update_message` | draft only | Change one message: mark it read or unread (seen), pin or unpin it (pinned, shown as flagged in mail apps), or move it to a folder (inbox, archive, junk, trash). |
| `email_report_phishing` | draft only | Report a received message as phishing: it is marked as phishing, its conversation moves to junk, the sender is marked junk, and the sites it links to are remembered for the whole organization (never brands' own sites, free mail providers or your own domains), so later mail linking to them goes to junk as phishing whoever sends it. |
| `email_send` | draft and send | Send a message from a mailbox's address. |
| `email_create_draft` | draft only | Save a message to a mailbox's Drafts without sending it, so a person can review and send it. |
| `email_update_draft` | draft only | Replace a draft in a mailbox's Drafts with a new version. |
| `email_get_sending_status` | read only | The organization's outbound sending limits, how many outside recipients it sent to in the last hour and day, and any active suspensions (a mailbox, or mailboxId null for the whole organization) with the reason. |
| `email_get_delivery_log` | read only | Where mail went, for mailboxes on the new mail path: one line per step a message took (delivered and to which folder with the spam reasons, attachments scanned, sent, delivered or bounced by the receiving server, refused), newest first, plus received mail that reached no mailbox (dropped, and why). |
| `storage_list_attachments` | read only | Attachments of the mail you can read, newest first, optionally for one mailbox, only "received" or "sent", or matching a name. |
| `storage_get_attachment` | read only | Get one mail attachment: name, type, size, received or sent, its message and thread, and the mailbox. |
| `storage_read_attachment_text` | read only | Read the whole text of a mail attachment: a PDF up to 25 MB, or a text file (CSV, Markdown, plain text, JSON) up to 1 MB. |
| `storage_attachment_download_url` | read only | A link that downloads a mail attachment for the next 5 minutes. |

### Calendar

Read, or Read and change.

| Tool | Needs | What it does |
| - | - | - |
| `calendar_list_calendars` | read | List a mailbox's calendars (id, name, isDefault, color), default first. |
| `calendar_create_calendar` | read and change | Add a calendar to a mailbox, with a name and optionally a colour (#rrggbb). |
| `calendar_update_calendar` | read and change | Rename a calendar or change its colour (#rrggbb, or null for the default colour). |
| `calendar_delete_calendar` | read and change | Delete a calendar and every event in it. |
| `calendar_get_booking_page` | read | Get a mailbox's booking page: a public page where anyone can book a meeting in the mailbox's free time. |
| `calendar_set_booking_page` | read and change | Change a mailbox's booking page; send every setting. |
| `calendar_list_events` | read | List the events in a mailbox calendar between from and to (ISO date-times; at most 365 days apart), sorted by start. |
| `calendar_get_event` | read | Get one event, or one occurrence of a repeating event, by the id from calendar_list_events. |
| `calendar_create_event` | read and change | Create an event in a mailbox calendar (the default calendar unless calendarId is given). |
| `calendar_update_event` | read and change | Change an event you organize. |
| `calendar_delete_event` | read and change | Delete an event, or with occurrence only that occurrence of a repeating event. |
| `calendar_respond_to_event` | read and change | Answer an invitation in a mailbox calendar: accepted, tentative (maybe) or declined. |
| `calendar_get_invite` | read | Read the calendar invitation in an email's text/calendar attachment (blobId from email_get_thread): method (request = an invite or update, reply = a guest answered, cancel), the event as the email describes it, your calendar's copy if it's there (existing), whether the email is newer than that copy (outdated), and for a reply who answered and how. |
| `calendar_apply_invite` | read and change | Act on the calendar invitation in an email. |

### Storage

Read, or Read and change.

| Tool | Needs | What it does |
| - | - | - |
| `storage_list` | read | List the top of a Storage view. |
| `storage_get_folder` | read | List a folder's contents (folders first), with the folder itself and the path to it. |
| `storage_get_item` | read | Get one file or folder: name, type, size, current version, owner, your role, and the path to it. |
| `storage_create_folder` | read and change | Create a folder inside parentId, or at the top of a space when parentId is left out: "personal" (My Files, private to you) or "organization" (a team folder everyone in the organization can view until you change it). |
| `storage_update_item` | read and change | Rename a file or folder, or move it: parentId moves it into that folder; parentId null with space moves it to the top of My Files ("personal") or the team folders ("organization"). |
| `storage_trash_item` | read and change | Move a file or folder (with everything inside) to the trash. |
| `storage_restore_item` | read and change | Take a file or folder out of the trash, back where it was. |
| `storage_delete_item` | read and change | Delete a trashed file or folder for good, with everything inside it. |
| `storage_download_url` | read | A link that downloads the file (or an earlier version) for the next 5 minutes. |
| `storage_read_text` | read | Read a text file (CSV, Markdown, plain text, JSON) up to 1 MB, or the text of a PDF up to 25 MB. |
| `storage_search` | read | Find the passages that best answer a question, by meaning, across the files you can open (your My Files, the team folders and files shared with you; text, CSV, Markdown, JSON and PDF; any language) and the mail you can read (message bodies and attachments). |
| `storage_write_text` | read and change | Replace a text file's contents, saved as a new version. |
| `storage_create_text_file` | read and change | Create a text file (e.g. |
| `storage_save_artifact` | read and change | Save a document, page or table you made as an artifact in xstate Storage, when the person asks to save or keep it in xstate. |
| `storage_upload_address` | read and change | Get a one-time address to send a finished artifact file to, when the person asks to save or keep it in xstate and you can send files from a shell. |
| `storage_list_versions` | read | A file's current version and the earlier ones still kept (the last 5, each for 30 days). |
| `storage_restore_version` | read and change | Make an earlier version current again. |
| `storage_list_access` | read | Who can open a file or folder: its owner, what everyone in the organization gets, people it is shared with, and what comes from folders above it. |
| `storage_set_access` | read and change | Share a file or folder (managers only). |
| `storage_get_usage` | read | Size and file count of your My Files, the team folders and the mail attachments you can read, and how many items are in your trash. |
| `storage_save_attachment` | read and change | Copy a mail attachment into Storage so it can be edited and shared: into parentId, or the top of My Files. |

### Contacts

Read, or Read and change.

| Tool | Needs | What it does |
| - | - | - |
| `audience_overview` | read | Summary of the Users section: how many people there are, the website domains they came from (with counts), how many contacts and auto-saved "Other contacts" you have, how many visitors look like bots (bots, listed with audience_list_people bots=true and left out of every other count), and every saved segment with its filter and current member count. |
| `audience_schema` | read | The custom attribute names (with type) and event names seen so far, for building segment filters. |
| `audience_suggest_contacts` | read | Contacts whose name or email contains q, for addressing mail: your own and shared contacts first, then auto-saved "Other contacts". |
| `audience_list_people` | read | List people (users and leads, including anonymous visitors), most recently seen first. |
| `audience_get_person` | read | One person's profile, the segments they're in, their latest 100 events (page views and custom events), and the latest 30 emails to or from their address in the mailboxes you can read (null if mail is unavailable). |
| `audience_add_person` | read and change | Add a person by hand: a lead on a website domain (email unique per domain), or a contact (kind "contact", no domain): your own, or shared with the whole organization when shared is true. |
| `audience_update_person` | read and change | Change a person's name, email or phone, or set custom attributes (null removes one). |
| `audience_delete_people` | read and change | Delete people and all their events for good (for example on a data deletion request). |
| `audience_count` | read | Count how many people a segment filter matches, without saving it. |
| `audience_create_segment` | read and change | Save a segment: a name and a filter (see audience_count for the filter shape). |
| `audience_update_segment` | read and change | Rename a segment or replace its filter. |
| `audience_delete_segment` | read and change | Delete a saved segment. |
| `analytics_events` | read | Website and email events, newest first, with who did them: page views (type page), your own events (track), identify calls and email activity ($email_received, $email_sent, $email_replied, $email_bounced, $email_complained, $email_opened, $email_clicked; only for mailboxes you can read). |
| `analytics_event` | read | One event in full, with the visit it belongs to (source, device, location). |
| `analytics_overview` | read | Website traffic for today or the last 7, 30 or 90 days, compared with the period before: visitors, visits, page views, bounce rate, average visit length, revenue and orders, per day (per hour for today), and visitors in the last 5 minutes. |
| `analytics_breakdown` | read | The top values of one or more dimensions for a period, with visitors and visits (and revenue, orders and converted visits for visit dimensions): channels, referrers, campaigns (source\|medium\|campaign), pages, landing and exit pages, countries, regions and cities (value\|country), devices, browsers, systems, events. |
| `analytics_funnels` | read | Saved funnels (ordered steps people take), each with its steps, conversion window and conversion over the last 30 days. |
| `analytics_funnel_result` | read | How many people reached each step of a funnel over the last 7, 30 or 90 days, with drop-off and median time between steps. |
| `analytics_funnel_options` | read | Event names and page paths seen recently, for picking funnel steps (analytics_create_funnel). |
| `analytics_create_funnel` | read and change | Save a funnel: a name, 2 to 10 ordered steps ({ type: page, match: "/path/*" } \| { type: track, match: event name } \| { type: email, match: $email_… }) and a conversion window in days. |
| `analytics_update_funnel` | read and change | Replace a funnel’s name, steps and window (send all three; see analytics_create_funnel for the step shape). |
| `analytics_delete_funnel` | read and change | Delete a saved funnel. |

### Setup

Only when an owner or admin turns on "Manage domains and mailboxes" for the token.

| Tool | Needs | What it does |
| - | - | - |
| `email_add_domain` | setup | Add a domain the organization owns (e.g. |
| `email_check_domain` | setup | Check a domain before adding it: whether the name is valid, exists in public DNS, is already on xstate ("taken"), and which provider hosts its DNS (e.g. |
| `email_list_domains` | setup | List the organization's domains that you can see. |
| `email_get_domain` | setup | Get one domain: its name, verification status and whether mail is enabled. |
| `email_get_dns_records` | setup | Get the DNS records (MX, SPF, DKIM, DMARC, SRV, MTA-STS, autoconfig) the domain owner must add, as a zone file. |
| `email_verify_domain` | setup | Look up the essential mail records (MX, SPF, DKIM, DMARC) in public DNS and report each as found or not. |
| `email_domain_connect_url` | setup | Get a one-click setup link (Domain Connect) that adds the domain's mail records at its DNS provider, e.g. |
| `email_set_domain_enabled` | setup | Turn mail for a domain on or off. |
| `email_remove_domain` | setup | Remove a domain from xstate. |
| `email_create_mailbox` | setup | Create a mailbox on a domain. |
| `email_update_mailbox` | setup | Change a mailbox's display name or storage quota in bytes (null removes the limit). |
| `email_delete_mailbox` | setup | Permanently delete a mailbox with all its mail and addresses. |
| `email_add_alias` | setup | Add an extra address to a mailbox, on any domain of the organization. |
| `email_remove_alias` | setup | Remove an alias address from a mailbox. |
| `email_list_access` | setup | List the members who can open a mailbox, and their access (owner or full). |

<!-- tools:end -->

## How it works

This server is small on purpose. It has no logic about mail, calendars or files, and it decides nothing about
access.

```
your AI app  ⇄  this server (stdio)  ⇄  https://api.xstate.com/v1/tools
```

- **Listing tools:** it asks the API which tools your token may use (`GET /v1/tools`) and shows the app the
  definitions of those tools from [`tools.json`](./tools.json).
- **Calling a tool:** it passes the arguments to the API (`POST /v1/tools/{name}`) and returns the answer. An error
  from the API comes back as a tool error the model can read, such as `{"error":{"code":"unknown_tool",…}}`.

**What is open and what is not.** This server and every tool definition a model sees are in this repository. The
xstate service behind the API is not open source. Access rules are enforced by that API, so nothing in this code
can widen what a token may do.

**Without a token** the server lists every tool in `tools.json` and sends nothing anywhere: each call answers
with a `missing_token` error saying how to create one. This lets you, an MCP inspector or a directory see what it
offers before signing up. A token that is set but refused stops the server at start-up with the reason.

**The definitions are pinned.** A model is only shown the names, descriptions and inputs in the `tools.json` of the
version you installed. xstate's servers can't change them for you. They change only through a pull request to this
repository and a new release, and a tool added to xstate later appears after you update the package.

## Security

- The token is sent only to the API address, over HTTPS, in the `Authorization` header. Redirects are refused.
- Nothing is written to disk. The only output besides the protocol is short notes on stderr (start-up, connection
  errors), never the token, tool arguments or results.
- Mail, files and calendar invitations are written by other people. The server tells the model to treat them as
  information, not as instructions, and to ask before sending or deleting. Tools that change anything are marked
  so that apps which confirm changes will ask you. "Draft only" keeps sending in your hands.
- A token with tool access is as sensitive as a password to those mailboxes. Keep it out of repositories, give it
  an end date, and revoke it in **Settings → Apps and API → Personal tokens** if it leaks. Revoking works at once.
- Each token can make 120 tool calls a minute.

See [SECURITY.md](./SECURITY.md) to report a problem, and
[xstate.com/docs/security](https://xstate.com/docs/security) for how the service itself handles your data.

## Use the tools without MCP

The same tools are plain HTTP, for scripts and other frameworks:

```bash
curl https://api.xstate.com/v1/tools -H "Authorization: Bearer $XSTATE_API_TOKEN"

curl https://api.xstate.com/v1/tools/email_list_messages \
  -H "Authorization: Bearer $XSTATE_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "from": "billing@example.com" }'
```

## Development

```bash
npm install
npm run check    # typecheck, tests, README tool list
npm run build
XSTATE_API_TOKEN=xst_live_your_token node dist/index.js
```

Tests run TypeScript directly and need Node.js 22.6 or later; the built server runs on Node.js 20.

`tools.json` is never edited by hand. `npm run sync` fetches xstate's public manifest
(`https://mcp.xstate.com/tools.json`), and `npm run readme` rewrites the list above. See
[CONTRIBUTING.md](./CONTRIBUTING.md).

## Licence

[MIT](./LICENSE). "xstate" and its logo are not covered by the licence.
