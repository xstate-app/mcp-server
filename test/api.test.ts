import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError, createApi } from '../src/api.ts'

const TOKEN = 'xst_live_' + 'a'.repeat(40)
type Call = { url: string; init: RequestInit }

/** An API that answers every request the same way and remembers what it was asked. */
function fake(answer: () => Response | Promise<Response>) {
  const calls: Call[] = []
  const api = createApi({
    token: TOKEN,
    apiUrl: 'https://api.xstate.com',
    version: '9.9.9',
    timeoutMs: 50,
    fetch: (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} })
      return answer()
    }) as typeof fetch,
  })
  return { api, calls }
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const headers = (call: Call) => call.init.headers as Record<string, string>

describe('listTools', () => {
  it('asks GET /v1/tools with the token and returns the names', async () => {
    const { api, calls } = fake(() => json({ tools: [{ name: 'auth_me', description: 'x' }, { name: 'email_search' }, { nope: true }, 'junk'] }))
    assert.deepEqual(await api.listTools(), ['auth_me', 'email_search'])
    assert.equal(calls.length, 1)
    assert.equal(calls[0]!.url, 'https://api.xstate.com/v1/tools')
    assert.equal(calls[0]!.init.method, 'GET')
    assert.equal(headers(calls[0]!).Authorization, `Bearer ${TOKEN}`)
    assert.equal(headers(calls[0]!)['User-Agent'], 'xstate-mcp/9.9.9')
    assert.equal(calls[0]!.init.body, undefined)
  })

  it('returns nothing for an answer without a tool list', async () => {
    assert.deepEqual(await fake(() => json({})).api.listTools(), [])
    assert.deepEqual(await fake(() => json(['auth_me'])).api.listTools(), [])
  })
})

describe('callTool', () => {
  it('posts the arguments as JSON to the tool and returns the answer', async () => {
    const { api, calls } = fake(() => json({ messages: [], total: 0 }))
    assert.deepEqual(await api.callTool('email_list_messages', { from: 'a@b.c' }), { messages: [], total: 0 })
    assert.equal(calls[0]!.url, 'https://api.xstate.com/v1/tools/email_list_messages')
    assert.equal(calls[0]!.init.method, 'POST')
    assert.equal(calls[0]!.init.body, '{"from":"a@b.c"}')
    assert.equal(headers(calls[0]!)['Content-Type'], 'application/json')
  })

  it('keeps a tool name from changing the path', async () => {
    const { api, calls } = fake(() => json({}))
    await api.callTool('../emails?x=1', {})
    assert.equal(calls[0]!.url, 'https://api.xstate.com/v1/tools/..%2Femails%3Fx%3D1')
  })

  it('never follows a redirect, so the token goes nowhere else', async () => {
    const { api, calls } = fake(() => json({}))
    await api.callTool('auth_me', {})
    assert.equal(calls[0]!.init.redirect, 'error')
  })

  it('returns undefined for a tool that answers with no content', async () => {
    assert.equal(await fake(() => new Response(null, { status: 204 })).api.callTool('storage_trash_item', { itemId: 'x' }), undefined)
  })

  it("throws the API's own error, with its code, status and details", async () => {
    const { api } = fake(() => json({ error: { code: 'unknown_tool', message: 'This token has no tool called email_send', details: { hint: 'x' } } }, 404))
    await assert.rejects(api.callTool('email_send', {}), (err) => {
      assert.ok(err instanceof ApiError)
      assert.deepEqual([err.code, err.status, err.message, err.details], ['unknown_tool', 404, 'This token has no tool called email_send', { hint: 'x' }])
      return true
    })
  })

  it('still makes an error of an answer that is not JSON', async () => {
    const { api } = fake(() => new Response('<html>Bad gateway</html>', { status: 502 }))
    await assert.rejects(api.callTool('auth_me', {}), (err) => err instanceof ApiError && err.code === 'http_502' && err.status === 502)
  })

  it('says so when xstate cannot be reached, without leaking the token', async () => {
    const { api } = fake(() => {
      throw new TypeError(`fetch failed for Bearer ${TOKEN}`)
    })
    await assert.rejects(api.callTool('auth_me', {}), (err) => err instanceof ApiError && err.code === 'network_error' && err.status === 0 && !err.message.includes(TOKEN))
  })

  it('gives up after the time limit', async () => {
    const { api } = fake(() => {
      const err = new Error('timed out')
      err.name = 'TimeoutError'
      throw err
    })
    await assert.rejects(api.callTool('email_search', {}), (err) => err instanceof ApiError && err.code === 'timeout')
  })
})
