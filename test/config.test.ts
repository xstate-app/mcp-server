import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ConfigError, DEFAULT_API_URL, readConfig } from '../src/config.ts'

const TOKEN = 'xst_live_' + 'a'.repeat(40)

describe('readConfig', () => {
  it('uses the xstate API unless told otherwise', () => {
    assert.deepEqual(readConfig({ XSTATE_API_TOKEN: TOKEN }), { token: TOKEN, apiUrl: DEFAULT_API_URL })
  })

  it('trims the token and the address, and drops a trailing slash', () => {
    assert.deepEqual(readConfig({ XSTATE_API_TOKEN: ` ${TOKEN}\n`, XSTATE_API_URL: ' https://api.example.com/ ' }), { token: TOKEN, apiUrl: 'https://api.example.com' })
  })

  it('allows no token: the server then only lists its tools', () => {
    assert.deepEqual(readConfig({}), { token: null, apiUrl: DEFAULT_API_URL })
    assert.equal(readConfig({ XSTATE_API_TOKEN: '   ' }).token, null)
  })

  it('still checks the address when there is no token', () => {
    assert.throws(() => readConfig({ XSTATE_API_URL: 'http://api.xstate.com' }), ConfigError)
  })

  it('refuses a token with a space or line break inside', () => {
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: 'xst_live_abc def' }), ConfigError)
  })

  it('never sends the token over plain http, except to this computer', () => {
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: 'http://api.xstate.com' }), ConfigError)
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: 'ftp://api.xstate.com' }), ConfigError)
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: 'http://localhost.evil.com' }), ConfigError)
    for (const local of ['http://localhost:8788', 'http://127.0.0.1:8788', 'http://[::1]:8788', 'http://api.localhost:8788']) {
      assert.equal(readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: local }).apiUrl, local)
    }
  })

  it('refuses an address that is not one, or that carries a password', () => {
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: 'not a url' }), ConfigError)
    assert.throws(() => readConfig({ XSTATE_API_TOKEN: TOKEN, XSTATE_API_URL: 'https://user:pass@api.xstate.com' }), ConfigError)
  })
})
