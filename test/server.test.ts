import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ApiError, type Api } from '../src/api.ts'
import { parseManifest } from '../src/manifest.ts'
import { buildServer, callTool, grantedTools, NO_TOKEN_MESSAGE, toolError, toolResult, withoutToken } from '../src/server.ts'

const tool = (name: string) => ({
  name,
  title: `T ${name}`,
  description: `${name} description`,
  scope: 'mail.read',
  inputSchema: { type: 'object', properties: {} },
  annotations: { title: `T ${name}`, readOnlyHint: true, destructiveHint: false, openWorldHint: false },
})
const manifest = parseManifest({ name: 'xstate', instructions: 'Be careful.', tools: [tool('auth_me'), tool('email_list_messages'), tool('email_send')] })

function api(over: Partial<Api> = {}): Api & { calls: [string, Record<string, unknown>][] } {
  const calls: [string, Record<string, unknown>][] = []
  return {
    calls,
    listTools: async () => ['auth_me', 'email_list_messages'],
    callTool: async (name, args) => {
      calls.push([name, args])
      return { ok: true }
    },
    ...over,
  }
}

describe('grantedTools', () => {
  it("shows only what the API granted, in tools.json's order, without the scope", () => {
    const { tools, missing } = grantedTools(manifest, ['email_list_messages', 'auth_me'])
    assert.deepEqual(tools.map((t) => t.name), ['auth_me', 'email_list_messages'])
    assert.equal('scope' in tools[0]!, false)
    assert.deepEqual(missing, [])
  })

  it('leaves out a granted tool this version has no definition for, and reports it', () => {
    const { tools, missing } = grantedTools(manifest, ['auth_me', 'calendar_teleport'])
    assert.deepEqual(tools.map((t) => t.name), ['auth_me'])
    assert.deepEqual(missing, ['calendar_teleport'])
  })

  it('shows nothing when nothing was granted', () => {
    assert.deepEqual(grantedTools(manifest, []).tools, [])
  })
})

describe('callTool', () => {
  it('passes the arguments on and returns the answer as text and structured content', async () => {
    const a = api()
    const result = await callTool(manifest, a, 'email_list_messages', { from: 'a@b.c' })
    assert.deepEqual(a.calls, [['email_list_messages', { from: 'a@b.c' }]])
    assert.deepEqual(result, { content: [{ type: 'text', text: '{"ok":true}' }], structuredContent: { ok: true } })
  })

  it('sends an empty object when the model gave no arguments, or something that is not an object', async () => {
    const a = api()
    await callTool(manifest, a, 'auth_me', undefined)
    await callTool(manifest, a, 'auth_me', ['x'])
    assert.deepEqual(a.calls, [['auth_me', {}], ['auth_me', {}]])
  })

  it('never calls the API for a tool that is not in tools.json', async () => {
    const a = api()
    const result = await callTool(manifest, a, 'tokens_create', { name: 'x' })
    assert.equal(a.calls.length, 0)
    assert.equal(result.isError, true)
    assert.match(result.content[0]!.text, /"code":"unknown_tool"/)
  })

  it("turns the API's refusal into a tool error the model can read", async () => {
    const a = api({
      callTool: async () => {
        throw new ApiError('unknown_tool', 'This token has no tool called email_send', 404)
      },
    })
    const result = await callTool(manifest, a, 'email_send', {})
    assert.deepEqual(result, { isError: true, content: [{ type: 'text', text: '{"error":{"code":"unknown_tool","message":"This token has no tool called email_send"}}' }] })
  })

  it('does not pass on what an unexpected failure said', async () => {
    const a = api({
      callTool: async () => {
        throw new Error('secret internals')
      },
    })
    const result = await callTool(manifest, a, 'auth_me', {})
    assert.equal(result.isError, true)
    assert.equal(result.content[0]!.text.includes('secret internals'), false)
  })
})

describe('withoutToken', () => {
  it('lists every tool in tools.json', async () => {
    const api = withoutToken(manifest)
    const { tools, missing } = grantedTools(manifest, await api.listTools())
    assert.deepEqual(tools.map((t) => t.name), ['auth_me', 'email_list_messages', 'email_send'])
    assert.deepEqual(missing, [])
  })

  it('answers every call with how to set a token', async () => {
    const result = await callTool(manifest, withoutToken(manifest), 'auth_me', {})
    assert.equal(result.isError, true)
    const { error } = JSON.parse(result.content[0]!.text)
    assert.equal(error.code, 'missing_token')
    assert.equal(error.message, NO_TOKEN_MESSAGE)
    assert.match(error.message, /Personal tokens/)
  })

  it('still refuses a tool that is not in tools.json as unknown', async () => {
    const result = await callTool(manifest, withoutToken(manifest), 'tokens_create', {})
    assert.match(result.content[0]!.text, /"code":"unknown_tool"/)
  })
})

describe('toolResult and toolError', () => {
  it('says Done for a tool that returns nothing', () => {
    assert.deepEqual(toolResult(undefined), { content: [{ type: 'text', text: 'Done.' }] })
    assert.deepEqual(toolResult(null), { content: [{ type: 'text', text: 'Done.' }] })
  })

  it('gives a list as text only: structured content must be an object', () => {
    assert.deepEqual(toolResult([1, 2]), { content: [{ type: 'text', text: '[1,2]' }] })
  })

  it('includes details when there are any', () => {
    assert.match(toolError('invalid_input', 'Bad', { field: 'to' }).content[0]!.text, /"details":\{"field":"to"\}/)
  })
})

describe('buildServer', () => {
  it('builds a server for the manifest', () => {
    assert.ok(buildServer({ manifest, api: api(), version: '1.2.3' }))
  })
})
