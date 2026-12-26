// Vitest's "list --json" omits skipped and todo cases. Its collection API retains both.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import MagicString from 'magic-string'
import { parseSync } from 'oxc-parser'

// Vitest looks for test()/it() in Vite's transformed JS. Give standalone type
// assertions names before their type arguments disappear. tsc still checks the
// original files, and the source map ties its diagnostics to the same cases.
const typeAssertions = {
  name: 'roster-type-assertions',
  enforce: 'pre',
  transform(source, file) {
    if (!/\.test-d\.[mc]?[jt]sx?$/.test(file)) return
    const { program, errors } = parseSync(file, source)
    if (errors.length) throw Error(`${file}: ${errors[0].message}`)
    const imports = new Map()
    for (const node of program.body) {
      if (
        node.type !== 'ImportDeclaration' ||
        !['vitest', 'vitest-native'].includes(node.source.value)
      )
        continue
      for (const spec of node.specifiers) {
        if (spec.type === 'ImportSpecifier')
          imports.set(spec.local.name, spec.imported.name)
      }
    }
    const code = new MagicString(source)
    for (const node of program.body) {
      // Named tests already own their nested assertions.
      if (
        node.type !== 'ExpressionStatement' ||
        node.expression.type !== 'CallExpression'
      )
        continue
      const call = node.expression
      let base = call
      while (
        base.type === 'MemberExpression' ||
        (base.type === 'CallExpression' && base.callee.type !== 'Identifier')
      )
        base = base.type === 'MemberExpression' ? base.object : base.callee
      if (base.type !== 'CallExpression') continue
      const kind = imports.get(base.callee.name)
      if (kind !== 'assertType' && !(kind === 'expectTypeOf' && base !== call)) continue
      const title = source.slice(call.start, call.end)
      code.appendLeft(call.start, `test(${JSON.stringify(title)}, () => { `)
      code.appendRight(call.end, ' })')
    }
    if (code.hasChanged())
      return {
        code: code.toString(),
        map: code.generateMap({ source: file, hires: true }),
      }
  },
}

const [output, ...args] = process.argv.slice(2)
const require = createRequire(resolve('package.json'))
const pkg = require('./package.json')
const runner = pkg.devDependencies?.['vitest-native'] ? 'vitest-native' : 'vitest'
const { createVitest, parseCLI, startVitest } = await import(
  pathToFileURL(require.resolve(runner + '/node'))
)
const { options, filter } = parseCLI(['vitest', ...args])
const config = { ...options, watch: false, run: true, maxWorkers: 2 }
const vite = options.typecheck?.enabled ? { plugins: [typeAssertions] } : {}

if (output === 'run') {
  await startVitest('test', filter, config, vite)
} else {
  const ctx = await createVitest('test', config, vite)
  try {
    const { testModules, unhandledErrors } = await ctx.collect(filter)
    const rows = []
    const errors = [...unhandledErrors]
    for (const file of testModules) {
      for (const suite of [file, ...file.children.allSuites()])
        errors.push(...suite.errors())
      for (const test of file.children.allTests()) {
        rows.push({ file: file.moduleId, title: test.fullName })
      }
    }
    if (errors.length)
      throw new Error(errors.map((error) => error.stack || error.message).join('\n'))
    writeFileSync(output, JSON.stringify(rows))
  } finally {
    await ctx.close()
  }
}
