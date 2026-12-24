// Vitest's "list --json" omits skipped and todo cases. Its collection API retains both.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [output, ...args] = process.argv.slice(2)
const require = createRequire(resolve('package.json'))
const pkg = require('./package.json')
const runner = pkg.devDependencies?.['vitest-native'] ? 'vitest-native' : 'vitest'
const { createVitest, parseCLI } = await import(
  pathToFileURL(require.resolve(runner + '/node'))
)
const { options, filter } = parseCLI(['vitest', ...args])
const ctx = await createVitest('test', {
  ...options,
  watch: false,
  run: true,
  maxWorkers: 2,
})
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
