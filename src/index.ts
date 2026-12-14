#!/usr/bin/env node
// The command: `npx -y @xstate-app/mcp`, started by an MCP client and spoken to over stdio.
// stdout carries the protocol and nothing else; anything for the person running it goes to stderr.

import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { ApiError, createApi } from './api.ts'
import { ConfigError, readConfig } from './config.ts'
import { loadManifest, packageVersion } from './manifest.ts'
import { buildServer, withoutToken } from './server.ts'

const HELP = `xstate MCP server

Gives an AI app the xstate tools a personal API token allows: mail, calendar, files and contacts.
It is started by an MCP client (Claude, Cursor, VS Code, Codex) and talks to it over stdio.

Environment:
  XSTATE_API_TOKEN   a personal token created with "Use tools"
                     xstate → Settings → Apps and API → Personal tokens
                     Without one the server lists every tool but can't use them.
  XSTATE_API_URL     the API to call (default https://api.xstate.com)

Options:
  --version   print the version
  --help      print this

Docs: https://xstate.com/docs/mcp`

const log = (message: string) => process.stderr.write(`xstate-mcp: ${message}\n`)

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const version = packageVersion()
  if (args.includes('--version') || args.includes('-v')) return void process.stdout.write(`${version}\n`)
  if (args.includes('--help') || args.includes('-h')) return void process.stdout.write(`${HELP}\n`)

  const config = readConfig(process.env)
  const manifest = loadManifest()

  if (!config.token) {
    log(`XSTATE_API_TOKEN is not set: listing all ${manifest.tools.length} tools, but every call will ask for a token.`)
    serveStdio(() => buildServer({ manifest, api: withoutToken(manifest), version, log }), { onerror: (error) => log(error.message) })
    return
  }
  const token = config.token
  const api = createApi({ ...config, token, version })

  // Check the token before a client connects, so a wrong one says why here instead of as an empty tool list.
  // With a short time limit of its own: a client is waiting for this process to answer.
  try {
    const granted = await createApi({ ...config, token, version, timeoutMs: 10_000 }).listTools()
    log(`ready: ${granted.length} tools for this token (${config.apiUrl})`)
  } catch (err) {
    // A refusal is final: stop. Anything else (no network yet, a slow start) may pass, so carry on.
    if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 429) {
      throw new ConfigError(`xstate refused XSTATE_API_TOKEN (${err.code}): ${err.message}`)
    }
    log(`couldn't check the token yet: ${err instanceof Error ? err.message : String(err)}`)
  }

  serveStdio(() => buildServer({ manifest, api, version, log }), { onerror: (error) => log(error.message) })
}

main().catch((err: unknown) => {
  log(err instanceof ConfigError ? err.message : err instanceof Error ? (err.stack ?? err.message) : String(err))
  process.exit(1)
})
