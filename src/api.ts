// The two xstate API calls this server makes, and nothing else:
//
//   GET  /v1/tools          the names of the tools the token may call
//   POST /v1/tools/{name}   calls one, with its arguments as the JSON body
//
// The token is sent as `Authorization: Bearer` to the configured API address only. Redirects are refused, so an
// answer can never send the token on to another host.

import type { Config } from './config.ts'

/** A refusal from the API, or a failure to reach it, in the API's own shape: a code a program can act on. */
export class ApiError extends Error {
  override name = 'ApiError'
  readonly code: string
  /** The HTTP status, or 0 when the API couldn't be reached at all. */
  readonly status: number
  readonly details?: Record<string, unknown>

  constructor(code: string, message: string, status: number, details?: Record<string, unknown>) {
    super(message)
    this.code = code
    this.status = status
    if (details) this.details = details
  }
}

export type Api = {
  /** The names of the tools this token may call. */
  listTools(): Promise<string[]>
  /** Calls a tool. `undefined` for one that returns nothing. Throws ApiError when the API refuses. */
  callTool(name: string, args: Record<string, unknown>): Promise<unknown>
}

export type ApiOptions = Config & {
  token: string
  /** This package's version, for the User-Agent. */
  version: string
  /** Replaceable for tests. */
  fetch?: typeof fetch
  /** How long one request may take. A tool that searches a large mailbox can need a while. */
  timeoutMs?: number
}

export function createApi(options: ApiOptions): Api {
  const send = options.fetch ?? fetch
  const timeoutMs = options.timeoutMs ?? 60_000

  async function request(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>): Promise<unknown> {
    let response: Response
    try {
      response = await send(`${options.apiUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${options.token}`,
          Accept: 'application/json',
          'User-Agent': `xstate-mcp/${options.version}`,
          ...(body && { 'Content-Type': 'application/json' }),
        },
        ...(body && { body: JSON.stringify(body) }),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (err) {
      const timedOut = err instanceof Error && err.name === 'TimeoutError'
      throw new ApiError(
        timedOut ? 'timeout' : 'network_error',
        timedOut ? `xstate didn't answer within ${Math.round(timeoutMs / 1000)} seconds.` : `Couldn't reach xstate at ${options.apiUrl}.`,
        0,
      )
    }

    if (response.status === 204) return undefined
    const text = await response.text()
    let json: unknown
    try {
      json = text ? JSON.parse(text) : undefined
    } catch {
      json = undefined
    }
    if (response.ok) return json

    const error = isRecord(json) && isRecord(json.error) ? json.error : undefined
    throw new ApiError(
      typeof error?.code === 'string' ? error.code : `http_${response.status}`,
      typeof error?.message === 'string' ? error.message : `xstate answered ${response.status}.`,
      response.status,
      isRecord(error?.details) ? error.details : undefined,
    )
  }

  return {
    async listTools() {
      const answer = await request('GET', '/v1/tools')
      const tools = isRecord(answer) && Array.isArray(answer.tools) ? answer.tools : []
      return tools.flatMap((tool) => (isRecord(tool) && typeof tool.name === 'string' ? [tool.name] : []))
    },
    callTool(name, args) {
      return request('POST', `/v1/tools/${encodeURIComponent(name)}`, args)
    },
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
