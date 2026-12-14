// tools.json: the definition of every xstate tool, shipped inside this package.
//
// A model is only ever shown the definitions in this file, so what you can read here is what it sees. The API
// decides which of them a token may use, but it cannot change a tool's name, description or inputs for an installed
// version: those change only through a reviewed update to tools.json and a new release (scripts/sync-tools.mjs).

import { readFileSync } from 'node:fs'
import { isRecord } from './api.ts'

export type Tool = {
  name: string
  title: string
  description: string
  inputSchema: { type: 'object'; properties?: Record<string, unknown>; required?: string[]; [key: string]: unknown }
  annotations: { title: string; readOnlyHint: boolean; destructiveHint: boolean; openWorldHint: boolean }
}

/** A tool as tools.json lists it: with the access level a token needs for it, which a model is not shown. */
export type ManifestTool = Tool & { scope: string }

export type Manifest = {
  name: string
  /** What the server tells every client when it connects. */
  instructions: string
  tools: ManifestTool[]
}

/** Checks a parsed tools.json has the shape this server relies on. Throws with the first thing that is wrong. */
export function parseManifest(value: unknown): Manifest {
  if (!isRecord(value)) throw new Error('tools.json is not an object')
  if (typeof value.name !== 'string' || !value.name) throw new Error('tools.json has no name')
  if (typeof value.instructions !== 'string') throw new Error('tools.json has no instructions')
  if (!Array.isArray(value.tools) || !value.tools.length) throw new Error('tools.json has no tools')
  const seen = new Set<string>()
  for (const tool of value.tools as unknown[]) {
    const name = isRecord(tool) && typeof tool.name === 'string' ? tool.name : ''
    if (!isRecord(tool) || !/^[a-z][a-z0-9_]{0,63}$/.test(name)) throw new Error(`tools.json has a tool with a bad name: ${JSON.stringify(name)}`)
    if (seen.has(name)) throw new Error(`tools.json lists ${name} twice`)
    seen.add(name)
    for (const field of ['title', 'description', 'scope'] as const) {
      if (typeof tool[field] !== 'string' || !tool[field]) throw new Error(`${name} has no ${field}`)
    }
    if (!isRecord(tool.inputSchema) || tool.inputSchema.type !== 'object') throw new Error(`${name} has no object input schema`)
    const hints = tool.annotations
    if (!isRecord(hints) || typeof hints.readOnlyHint !== 'boolean' || typeof hints.destructiveHint !== 'boolean' || typeof hints.openWorldHint !== 'boolean') {
      throw new Error(`${name} has no annotations`)
    }
  }
  return value as Manifest
}

/** The tools.json at the root of this package, whether running from src/ or from the built dist/. */
export function loadManifest(): Manifest {
  return parseManifest(JSON.parse(readFileSync(new URL('../tools.json', import.meta.url), 'utf8')))
}

/** This package's version, from its package.json. */
export function packageVersion(): string {
  const pkg: unknown = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  return isRecord(pkg) && typeof pkg.version === 'string' ? pkg.version : '0.0.0'
}

/** A tool as an MCP client is shown it. */
export function toolFor({ name, title, description, inputSchema, annotations }: ManifestTool): Tool {
  return { name, title, description, inputSchema, annotations }
}
