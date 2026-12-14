# Security

## Reporting a problem

Please don't open a public issue for a security problem.

- Use **Report a vulnerability** on this repository's Security tab (GitHub private vulnerability reporting), or
- email **hello@xstate.com** with "Security" in the subject.

Say what you found, how to reproduce it and what it lets someone do. Problems in the xstate service itself (the API, the apps, mail handling) are welcome at the same address.

Only the latest release is supported: fixes go into a new version.

## What this server does with your token

- It reads `XSTATE_API_TOKEN` from the environment and sends it in the `Authorization` header to the API address
  only: `https://api.xstate.com`, or the `XSTATE_API_URL` you set.
- That address must be `https://`. Plain `http://` is accepted only for `localhost`, for development.
- It refuses redirects, so an answer can't send the token to another host.
- It writes nothing to disk. Besides the protocol it prints only short notes to stderr (start-up, connection
  errors): never the token, tool arguments or results.
- It makes two kinds of request and no others: `GET /v1/tools` and `POST /v1/tools/{name}`.
- With no token set it makes no requests at all: it lists the tools in `tools.json` and answers each call with an
  error asking for a token.

## What it cannot do

Access is enforced by the xstate API, not by this code. A changed copy of this server can't reach a mailbox,
a tool or an organization the token wasn't given. What a token may do is chosen when it is created in
**Settings → Apps and API → Personal tokens**.

## Tool definitions are reviewed

A model reads tool names and descriptions as written, so they are a place an attacker would want to put
instructions. The definitions in `tools.json` ship inside each release and are not fetched at run time. Updates
come through `scripts/sync-tools.mjs`, which opens a pull request that a maintainer reads before it is merged.

## If a token leaks

Revoke it in **Settings → Apps and API → Personal tokens**. It stops working on the next request. Owners and
admins can revoke any member's token and can turn tokens off for the whole organization.
