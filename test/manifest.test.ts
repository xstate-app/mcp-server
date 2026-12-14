import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { loadManifest, packageVersion, parseManifest, toolFor } from '../src/manifest.ts'

const tool = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  title: `T ${name}`,
  description: `${name} description`,
  scope: 'mail.read',
  inputSchema: { type: 'object', properties: {} },
  annotations: { title: `T ${name}`, readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  ...extra,
})
const doc = (tools: unknown[], extra: Record<string, unknown> = {}) => ({ name: 'xstate', instructions: 'Be careful.', tools, ...extra })

describe('the shipped tools.json', () => {
  const manifest = loadManifest()

  it('is valid and names the server', () => {
    assert.equal(manifest.name, 'xstate')
    assert.ok(manifest.instructions.length > 100)
    assert.ok(manifest.tools.length >= 50)
  })

  it('never asks a model for the organization: the token decides it', () => {
    for (const t of manifest.tools) assert.equal(t.inputSchema.properties?.organizationId, undefined, t.name)
  })

  it('marks every tool that is not read-only as a change, so clients ask first', () => {
    for (const t of manifest.tools) assert.equal(t.annotations.destructiveHint, !t.annotations.readOnlyHint, t.name)
  })

  it('has the tools everything else depends on', () => {
    const names = new Set(manifest.tools.map((t) => t.name))
    for (const name of ['auth_me', 'email_list_folders', 'email_list_messages', 'email_search', 'email_create_draft', 'email_send']) assert.ok(names.has(name), name)
  })
})

describe('parseManifest', () => {
  it('accepts a well-formed document', () => {
    assert.equal(parseManifest(doc([tool('auth_me'), tool('email_send')])).tools.length, 2)
  })

  it('refuses anything a model should not be shown', () => {
    const bad: [string, unknown][] = [
      ['not an object', []],
      ['no name', doc([tool('a')], { name: '' })],
      ['no instructions', doc([tool('a')], { instructions: undefined })],
      ['no tools', doc([])],
      ['a tool that is not an object', doc(['auth_me'])],
      ['a name with a space', doc([tool('auth me')])],
      ['a name with a path in it', doc([tool('../emails')])],
      ['the same tool twice', doc([tool('a'), tool('a')])],
      ['no description', doc([tool('a', { description: '' })])],
      ['no scope', doc([tool('a', { scope: undefined })])],
      ['an input that is not an object schema', doc([tool('a', { inputSchema: { type: 'string' } })])],
      ['no annotations', doc([tool('a', { annotations: {} })])],
    ]
    for (const [what, value] of bad) assert.throws(() => parseManifest(value), Error, what)
  })
})

describe('toolFor', () => {
  it('shows a client the definition without the scope', () => {
    const shown = toolFor(parseManifest(doc([tool('auth_me')])).tools[0]!)
    assert.deepEqual(Object.keys(shown), ['name', 'title', 'description', 'inputSchema', 'annotations'])
  })
})

describe('packageVersion', () => {
  it('reads the version from package.json', () => {
    assert.match(packageVersion(), /^\d+\.\d+\.\d+/)
  })
})
