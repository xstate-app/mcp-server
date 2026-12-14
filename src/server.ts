// The MCP server: tools.json's definitions on one side, the xstate API on the other.
//
// It holds no logic about mail, calendars or files, and decides nothing about access. Listing tools asks the API
// which ones the token may use; calling a tool passes the arguments on and hands back the answer. Everything a
// token can and can't do is enforced by the API.

import { Server, type CallToolResult, type ListToolsResult } from '@modelcontextprotocol/server'
import { ApiError, isRecord, type Api } from './api.ts'
import { toolFor, type Manifest, type Tool } from './manifest.ts'

export type ServerOptions = {
  manifest: Manifest
  api: Api
  /** This package's version. */
  version: string
  /** Where notes for the person running the server go. Never stdout: that carries the protocol. */
  log?: (message: string) => void
}

export type ToolResult = {
  content: { type: 'text'; text: string }[]
  structuredContent?: Record<string, unknown>
  isError?: boolean
}

/** An API answer as a tool result: the JSON as text for every client, and as structured content when it is an object. */
export function toolResult(result: unknown): ToolResult {
  if (result === undefined || result === null) return { content: [{ type: 'text', text: 'Done.' }] }
  const text = JSON.stringify(result)
  return { content: [{ type: 'text', text }], ...(isRecord(result) && { structuredContent: result }) }
}

/** A failure the model can read and act on (a wrong id, a missing field, no access), not a protocol error. */
export function toolError(code: string, message: string, details?: Record<string, unknown>): ToolResult {
  return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: { code, message, ...(details && { details }) } }) }] }
}

/**
 * The tools to show for the names the API granted: tools.json's definitions, in its order. A granted name that
 * tools.json doesn't have is left out (it is newer than this package) and returned in `missing`.
 */
export function grantedTools(manifest: Manifest, granted: readonly string[]): { tools: Tool[]; missing: string[] } {
  const names = new Set(granted)
  const known = new Set(manifest.tools.map((tool) => tool.name))
  return {
    tools: manifest.tools.filter((tool) => names.has(tool.name)).map(toolFor),
    missing: granted.filter((name) => !known.has(name)),
  }
}

export const NO_TOKEN_MESSAGE =
  'XSTATE_API_TOKEN is not set, so this server can list its tools but not use them. In xstate, open Settings → ' +
  'Apps and API → Personal tokens, create a token with "Use tools", and set it as XSTATE_API_TOKEN in this ' +
  "server's environment."

/**
 * The API as it looks with no token: every tool in tools.json is listed, and every call answers with how to set a
 * token. Nothing is sent anywhere. The list is the same one xstate publishes at mcp.xstate.com/tools.json.
 */
export function withoutToken(manifest: Manifest): Api {
  return {
    listTools: async () => manifest.tools.map((tool) => tool.name),
    callTool: async () => {
      throw new ApiError('missing_token', NO_TOKEN_MESSAGE, 401)
    },
  }
}

/** Calls one tool and never throws for something the model or the token did: that comes back as a tool error. */
export async function callTool(manifest: Manifest, api: Api, name: string, args: unknown): Promise<ToolResult> {
  // Only tools this package describes can be called: a model can't reach one it was never shown a definition for.
  if (!manifest.tools.some((tool) => tool.name === name)) return toolError('unknown_tool', `There is no tool called ${name}`)
  try {
    return toolResult(await api.callTool(name, isRecord(args) ? args : {}))
  } catch (err) {
    if (err instanceof ApiError) return toolError(err.code, err.message, err.details)
    return toolError('internal_error', 'Something went wrong in the xstate MCP server')
  }
}

export function buildServer({ manifest, api, version, log = () => {} }: ServerOptions): Server {
  const server = new Server({ name: manifest.name, version }, { capabilities: { tools: {} }, instructions: manifest.instructions })
  let warned = ''

  server.setRequestHandler('tools/list', async () => {
    const { tools, missing } = grantedTools(manifest, await api.listTools())
    // Once per set of names, not on every listing.
    if (missing.length && missing.join() !== warned) {
      warned = missing.join()
      log(`${missing.length} newer tool${missing.length === 1 ? ' is' : 's are'} not in this version (${missing.join(', ')}). Update @xstate-app/mcp to use ${missing.length === 1 ? 'it' : 'them'}.`)
    }
    return { tools: tools as ListToolsResult['tools'] }
  })

  server.setRequestHandler('tools/call', async (request) => (await callTool(manifest, api, request.params.name, request.params.arguments)) as CallToolResult)

  return server
}
