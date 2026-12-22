# Contributing

Thanks for helping. This repository is the open-source MCP server for xstate. It is deliberately small: it turns
MCP requests into calls to the xstate API and back.

## What fits here

- Bugs in this server: protocol handling, errors, start-up, configuration.
- Setup instructions for more MCP clients.
- Tests and documentation.

## What doesn't

- **New tools, or changes to a tool's name, description or inputs.** Tools are defined by the xstate service, and
  `tools.json` is a copy of its public manifest. A hand edit would be overwritten by the next sync, and the API
  wouldn't know the tool. Open an issue describing what you need instead.
- **Access rules.** They are enforced by the API, not here.

## Working on it

```bash
npm install
npm run check   # typecheck, tests, README tool list
npm run build
```

Tests need Node.js 22.6 or later. To try your build, create a token with **Use tools** in xstate and run:

```bash
XSTATE_API_TOKEN=xst_live_your_token node dist/index.js
```

The server speaks MCP on stdin and stdout, so start it from an MCP client or the
[MCP Inspector](https://github.com/modelcontextprotocol/inspector). Never write to stdout in the server: it
carries the protocol. Notes for the person running it go to stderr.

Please keep pull requests focused, add a test for a fix, and never include a real token in an issue, a test or a
commit.

## For maintainers

- **Tool updates.** The `sync-tools` workflow runs daily: it fetches `https://mcp.xstate.com/tools.json`, and when
  it differs from `tools.json` opens a pull request listing what was added, removed or changed. Read the diff as a
  model would: a description is text an AI will follow. Merge, then release. The workflow needs **Allow GitHub
  Actions to create and approve pull requests** turned on in the repository's Actions settings.
- **Releasing.** Raise `version` in `package.json`, add the changes to `CHANGELOG.md`, and push a tag `vX.Y.Z` that
  matches. The `publish` workflow checks, builds and publishes to npm with provenance, using npm trusted publishing:
  no npm token is stored in this repository.
- **Trusted publishing setup (once).** On npmjs.com, open `@xstate-app/mcp` → **Settings → Trusted publishing** and
  add GitHub Actions with user `xstate-app`, repository `xstate-app/mcp-server`, workflow `publish.yml` and no
  environment. A new setting must see a successful publish within 2 days or it expires. Then, under **Publishing
  access**, choose **Require two-factor authentication and disallow tokens**. The repository must be public, and
  `repository.url` in `package.json` must keep pointing at it.
- **The first version.** If npm offers no Trusted publishing settings before the package exists, publish `0.1.0` once
  by hand from a clean checkout (`npm ci && npm run check && npm run build && npm publish --access public`, with
  your 2FA code), then set up trusted publishing for every later version. That one version has no provenance.
- **MCP Registry.** `mcpName` in `package.json` ties the npm package to the `com.xstate/xstate` registry entry.
- **Cursor / Grok Build plugin.** `.cursor-plugin/plugin.json`, `mcp.json` and `assets/logo.svg` make this repository a
  plugin for the hosted server. Its `version` is separate from the npm package's: raise it when one of those files
  changes. They are not part of the npm package.
