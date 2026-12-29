import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'

const requireModule = createRequire(import.meta.url)
const { discoverWorkspaces } = requireModule(
  './workspaces.ts'
) as typeof import('./workspaces')

// Feed the published builder's --root interface concrete package directories.
// The standalone binary still supports arbitrary consumers' workspace patterns.
const args = process.argv.slice(2)
const index = args.indexOf('--root')
const root = index === -1 ? process.cwd() : args.splice(index, 2)[1]
if (index === -1 && !args.includes('--list')) {
  const { preparePackageSources } = requireModule(
    './package-sources.ts'
  ) as typeof import('./package-sources')
  preparePackageSources()
}
const packages = discoverWorkspaces(root)
const tools =
  index === -1 ? packages : discoverWorkspaces(join(import.meta.dirname, '../..'))
const builder = tools.find((pkg) => pkg.name === '@thestralui/build')
if (!builder) throw Error('Workspace @thestralui/build is missing')
const directory = mkdtempSync(join(tmpdir(), 'thestralui-workspaces-'))
const cleanup = () => rmSync(directory, { recursive: true, force: true })
process.once('exit', cleanup)
try {
  const workspaces = packages.map((pkg) => pkg.root)
  writeFileSync(join(directory, 'package.json'), JSON.stringify({ workspaces }))
  const entry = join(builder.root, 'thestralui-build-workspace.js')
  args.push('--root', directory)
  if (args.includes('--list')) {
    // The builder reports paths relative to the manifest it read.
    const list = execFileSync(process.execPath, [entry, ...args], { encoding: 'utf8' })
    for (const line of list.split('\n').filter(Boolean)) {
      const [name, dir, command] = line.split('\t')
      console.info([name, relative(root, resolve(directory, dir)), command].join('\t'))
    }
  } else {
    process.argv.splice(2, Infinity, ...args)
    requireModule(entry)
  }
} finally {
  process.off('exit', cleanup)
  cleanup()
}
