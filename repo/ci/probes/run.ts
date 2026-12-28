import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { sourceRevision } from '../../release/lib/source-revision.mjs'
import {
  assertLocalBaselineWrite,
  compare,
  loadBaseline,
  writeBaseline,
  type Violation,
} from '../lib/exceptions'

export interface Gate {
  name: string
  description: string
  run(): Promise<{ violations: Violation[]; notes: string[] }>
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      prefix: { type: 'string' },
      'write-baseline': { type: 'boolean' },
      reason: { type: 'string' },
      expires: { type: 'string' },
    },
  })
  const [selected] = positionals
  if (
    values.prefix !== undefined &&
    (selected || !/^(?:[a-z0-9]+-)+$/.test(values.prefix))
  )
    throw Error('Use --prefix <workflow-name-> without a gate name')
  if (positionals.length > 1)
    throw Error('Select one gate by name, or omit the name to run all')
  if (values['write-baseline']) {
    assertLocalBaselineWrite()
    if (!selected || !values.reason?.trim() || !values.expires) {
      throw Error(
        'Usage: bun run gates <name> --write-baseline --reason <reason> --expires YYYY-MM-DD'
      )
    }
  } else if (values.reason !== undefined || values.expires !== undefined) {
    throw Error('--reason and --expires require --write-baseline')
  }

  const dir = join(process.cwd(), 'repo/ci/probes')
  const suffix = '.gate.ts'
  const names = (await readdir(dir))
    .filter((file) => file.endsWith(suffix))
    .map((file) => file.slice(0, -suffix.length))
    .sort()
  if (!names.length) throw Error(`No gates discovered in ${dir}`)
  if (selected !== undefined && !names.includes(selected))
    throw Error(`Unknown gate ${selected}. Available: ${names.join(', ')}`)
  const gates = selected
    ? [selected]
    : names.filter((name) => name.startsWith(values.prefix ?? ''))
  if (!gates.length) throw Error(`No gates match prefix ${values.prefix}`)
  const revision = sourceRevision()
  console.log(`Gate run commit=${revision.commit} tree=${revision.tree}`)
  let failures = 0
  if (!selected && !values.prefix) {
    let files: string[] = []
    try {
      files = await readdir('repo/ci/baselines')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    for (const file of files.sort()) {
      if (file.endsWith('.json') && !names.includes(file.slice(0, -5))) {
        failures++
        console.error(`FAIL repo/ci/baselines/${file}: no corresponding gate`)
      }
    }
  }

  for (const name of gates) {
    try {
      const module = await import(pathToFileURL(join(dir, name + suffix)).href)
      const gate: Gate = module.default ?? module
      if (
        gate.name !== name ||
        typeof gate.description !== 'string' ||
        !gate.description.trim() ||
        typeof gate.run !== 'function'
      ) {
        throw Error(
          `Expected ${name + suffix} to export its matching name, description and run()`
        )
      }
      const { violations, notes } = await gate.run()
      if (
        !Array.isArray(violations) ||
        !Array.isArray(notes) ||
        !notes.every((note) => typeof note === 'string')
      ) {
        throw Error('run() must return violations and notes arrays')
      }
      if (values['write-baseline']) {
        await writeBaseline(name, violations, values.reason!, values.expires!)
        console.log(`Wrote repo/ci/baselines/${name}.json`)
      }
      const baseline = await loadBaseline(name)
      const diff = compare(violations, baseline)
      const failed = Object.values(diff).some((rows) => rows.length)
      if (failed) failures++
      console.log(
        `${failed ? 'FAIL' : 'PASS'} ${name} — ${violations.length} findings, ${baseline.entries.length} baseline rows (commit=${revision.commit} tree=${revision.tree})`
      )
      for (const note of notes) console.log(`  ${note}`)
      for (const v of diff.new) {
        console.error(
          `  new ${v.path}${v.line ? ':' + v.line : ''} [${v.rule}] ${v.message ?? v.snippet} (${v.fingerprint})`
        )
      }
      for (const kind of ['expired', 'stale', 'surplus'] as const) {
        for (const e of diff[kind]) {
          console.error(
            `  ${kind} ${e.path} [${e.rule}] ${e.owner}, expires ${e.expires}: ${e.reason} (${e.fingerprint})`
          )
        }
      }
    } catch (error) {
      failures++
      console.error(`FAIL ${name} — ${error instanceof Error ? error.message : error}`)
    }
  }
  console.log(`${gates.length} gates run, ${failures} failures`)
  return failures ? 1 : 0
}

main()
  .then((code) => {
    process.exitCode = code
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
