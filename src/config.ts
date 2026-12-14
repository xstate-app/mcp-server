// What the server needs to run, read from the environment. Kept apart from the rest so it can be tested without a
// process: pass any object as `env`.

export type Config = {
  /**
   * The personal API token, sent only to `apiUrl`. Null when none is set: the server then lists every tool and
   * answers each call with how to set one, so a client or a directory can see what it offers without an account.
   */
  token: string | null
  /** The xstate API, without a trailing slash. */
  apiUrl: string
}

export const DEFAULT_API_URL = 'https://api.xstate.com'

/** A mistake in the setup, with a message written for the person fixing it. */
export class ConfigError extends Error {
  override name = 'ConfigError'
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Reads XSTATE_API_TOKEN (optional, see Config.token) and XSTATE_API_URL (optional).
 *
 * The API address must be https, so the token never travels in the clear. Plain http is accepted only for this
 * computer (localhost), which is how the API is run in development.
 */
export function readConfig(env: Record<string, string | undefined>): Config {
  const token = (env.XSTATE_API_TOKEN ?? '').trim() || null
  if (token && /\s/.test(token)) throw new ConfigError('XSTATE_API_TOKEN has a space or line break in it. Copy the token again.')

  const given = (env.XSTATE_API_URL ?? '').trim() || DEFAULT_API_URL
  let url: URL
  try {
    url = new URL(given)
  } catch {
    throw new ConfigError(`XSTATE_API_URL is not an address: ${given}`)
  }
  const local = LOCAL_HOSTS.has(url.hostname) || url.hostname.endsWith('.localhost')
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new ConfigError(`XSTATE_API_URL must start with https:// (http:// is only accepted for localhost): ${given}`)
  }
  if (url.username || url.password) throw new ConfigError('XSTATE_API_URL must not contain a user name or password.')
  return { token, apiUrl: url.origin + url.pathname.replace(/\/+$/, '') }
}
