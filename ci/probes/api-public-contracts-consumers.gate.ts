import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import ts from 'typescript-api'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import {
  componentProps,
  declarationOptions,
  withPackedDeclarations,
  type Declarations,
} from './api-public-contracts-declarations'

const path = 'tests/consumers/api-types/consumer-cases.json'
interface ConsumerCase {
  prop: string
  accept: string
  reject: string
}

export async function audit({ consumer, checker, modules }: Declarations) {
  const cases: Record<string, Record<string, ConsumerCase>> = JSON.parse(
    await readFile(path, 'utf8')
  )
  const violations: Violation[] = []
  const lines: string[] = [
    'type Props<T> = T extends (p: infer P, ...args: never[]) => unknown ? P : T extends new (...args: never[]) => { props: infer P } ? P : never',
    'type Typed<T> = 0 extends (1 & T) ? false : [T] extends [never] ? false : true',
    'type Assert<T extends true> = T',
  ]
  const owners = new Map<number, string>()
  const entries = new Set([
    'thestralui',
    '@thestralui/core',
    ...modules
      .filter((m) => m.subpath === '.' && m.pkg.dir.startsWith('code/ui/'))
      .map((m) => m.pkg.name),
    ...Object.keys(cases),
  ])
  for (const pkg of entries) {
    const exported = modules.find((m) => m.pkg.name + m.subpath.slice(1) === pkg)
    if (!exported) {
      violations.push({ path, rule: 'missing-consumer-entry', snippet: pkg })
      continue
    }
    for (const sym of exported.exports) {
      if (
        componentProps(checker, sym).length &&
        !Object.hasOwn(cases[pkg] ?? {}, sym.name)
      )
        violations.push({
          path,
          rule: 'unprobed-component',
          snippet: pkg + ' ' + sym.name,
        })
    }
    for (const [name, sample] of Object.entries(cases[pkg] ?? {})) {
      if (
        !/^[A-Z][$\w]*$/.test(name) ||
        !sample ||
        typeof sample.prop !== 'string' ||
        typeof sample.reject !== 'string' ||
        typeof sample.accept !== 'string'
      )
        throw Error(`Invalid consumer case for ${pkg} ${name}`)
      const id = 'C_' + pkg.replace(/[^\w]/g, '_') + '_' + name
      const start = lines.length
      lines.push(`import { ${name} as ${id} } from ${JSON.stringify(pkg)}`)
      lines.push(
        `type ${id}Props = Props<typeof ${id}>`,
        `type ${id}Typed = Assert<Typed<${id}Props>>`
      )
      const reject =
        '// @ts-expect-error ' +
        JSON.stringify([sample.prop, sample.accept, sample.reject])
      if (sample.prop) {
        const field = `${id}Props[${JSON.stringify(sample.prop)}]`
        lines.push(
          `const ${id}Accepted: ${field} = ${sample.accept}`,
          reject,
          `const ${id}Rejected: ${field} = ${sample.reject}`
        )
      } else {
        lines.push(
          `declare const ${id}Input: ${id}Props`,
          sample.accept === '()' ? `${id}()` : `${id}(${id}Input)`,
          reject,
          sample.accept === '()'
            ? `${id}({ ${JSON.stringify(sample.reject)}: true })`
            : `${id}({ ...${id}Input, ${JSON.stringify(sample.reject)}: true })`
        )
      }
      for (let n = start; n < lines.length; n++) owners.set(n, pkg + ' ' + name)
    }
  }
  const fileName = join(consumer, 'component-cases.ts')
  await writeFile(fileName, lines.join('\n'))
  const program = ts.createProgram([fileName], declarationOptions)
  for (const d of ts.getPreEmitDiagnostics(program)) {
    const line = d.file?.getLineAndCharacterOfPosition(d.start ?? 0).line
    const message = ts.flattenDiagnosticMessageText(d.messageText, ' ')
    if (d.file?.fileName !== fileName || line === undefined || !owners.has(line))
      throw Error(message)
    violations.push({
      path,
      rule: 'consumer-type-case',
      snippet: owners.get(line) + ' ' + lines[line] + ' TS' + d.code,
      message: owners.get(line) + ' TS' + d.code + ' ' + message,
    })
  }
  return {
    violations,
    notes: [
      `Compiled accepted and rejected inputs for ${Object.values(cases).reduce((n, c) => n + Object.keys(c).length, 0)} component bindings.`,
    ],
  }
}

export default {
  name: 'api-public-contracts-consumers',
  description:
    'Compile accepted and rejected consumer inputs for public component bindings against packed packages.',
  run: () => withPackedDeclarations(audit),
} satisfies Gate
