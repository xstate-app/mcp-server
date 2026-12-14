// Fetches xstate's public tool manifest and writes it to tools.json, the copy this package ships.
//
//   npm run sync            fetch https://mcp.xstate.com/tools.json and rewrite tools.json
//   npm run sync -- --check fail if tools.json differs from what xstate serves (changes nothing)
//
// XSTATE_TOOLS_URL overrides the address (a local API in development).
//
// A model is shown these definitions word for word, so a change is never applied on its own: the sync workflow
// opens a pull request with the summary printed here, and a person reads the diff before it is merged and released.

import { readFileSync, writeFileSync } from 'node:fs'

const url = process.env.XSTATE_TOOLS_URL || 'https://mcp.xstate.com/tools.json'
const file = new URL('../tools.json', import.meta.url)
const check = process.argv.includes('--check')

const response = await fetch(url, { headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(30_000) })
if (!response.ok) throw new Error(`${url} answered ${response.status}`)
const served = await response.json()

// The same rules the server applies when it loads the file (src/manifest.ts), so a bad manifest never lands.
if (!served || typeof served !== 'object' || served.name !== 'xstate' || typeof served.instructions !== 'string' || !Array.isArray(served.tools) || !served.tools.length) {
  throw new Error(`${url} is not an xstate tool manifest`)
}
for (const tool of served.tools) {
  if (!tool || typeof tool.name !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(tool.name)) throw new Error(`a tool has a bad name: ${JSON.stringify(tool?.name)}`)
  if (typeof tool.description !== 'string' || typeof tool.title !== 'string' || typeof tool.scope !== 'string') throw new Error(`${tool.name} is missing a title, description or scope`)
  if (tool.inputSchema?.type !== 'object') throw new Error(`${tool.name} has no object input schema`)
}

const next = JSON.stringify(served, null, 2) + '\n'
let current = ''
try {
  current = readFileSync(file, 'utf8')
} catch {
  // First run: there is nothing to compare with.
}
if (next === current) {
  console.log(`tools.json is up to date (${served.tools.length} tools)`)
  process.exit(0)
}

// What changed, for the pull request: a person should be able to see at a glance what a model will be told anew.
const before = current ? JSON.parse(current) : { instructions: '', tools: [] }
const old = new Map(before.tools.map((tool) => [tool.name, tool]))
const now = new Map(served.tools.map((tool) => [tool.name, tool]))
const added = [...now.keys()].filter((name) => !old.has(name))
const removed = [...old.keys()].filter((name) => !now.has(name))
const changed = [...now.keys()].filter((name) => old.has(name) && JSON.stringify(old.get(name)) !== JSON.stringify(now.get(name)))
const parts = (tool, was) =>
  ['title', 'description', 'scope', 'inputSchema', 'annotations'].filter((key) => JSON.stringify(tool[key]) !== JSON.stringify(was[key])).join(', ')
const lines = [
  ...added.map((name) => `- added \`${name}\` (${now.get(name).scope})`),
  ...removed.map((name) => `- removed \`${name}\``),
  ...changed.map((name) => `- changed \`${name}\`: ${parts(now.get(name), old.get(name))}`),
  ...(before.instructions !== served.instructions ? ['- changed the server instructions'] : []),
]
console.log(lines.length ? lines.join('\n') : '- formatting only')

if (check) {
  console.error(`tools.json differs from ${url}: run npm run sync`)
  process.exit(1)
}
writeFileSync(file, next)
console.log(`wrote ${served.tools.length} tools to tools.json`)
