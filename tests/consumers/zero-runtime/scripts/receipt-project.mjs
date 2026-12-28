import { cpSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { sourceRevision } from '../../../../repo/release/lib/source-revision.mjs'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace.ts'

// Control pages, generated rule inputs and island perturbations must all see
// the same project path, including when testing cold and warm caches.
export function createReceiptProject() {
  const source = path.resolve(import.meta.dirname, '..')
  const repository = path.resolve(source, '../../..')
  const revision = sourceRevision(repository)
  const { root, dispose } = createTestWorkspace('zero-runtime-', {
    nodeModules: path.join(repository, 'node_modules'),
  })
  for (const name of readdirSync(source)) {
    if (
      ['fixtures', 'pages', 'scripts', 'src', 'package.json', 'tsconfig.json'].includes(
        name
      ) ||
      /\.(html|config\.mts|config\.mjs|cjs)$/.test(name) ||
      /^thestralui\..*\.ts$/.test(name)
    ) {
      cpSync(path.join(source, name), path.join(root, name), { recursive: true })
    }
  }

  // The separate browser job serves only finished bundles and reads receipts.
  function publish(...outputs) {
    const zero = '.thestralui/zero'
    for (const file of readdirSync(path.join(root, zero))) {
      if (file.endsWith('.json')) outputs.push(path.join(zero, file))
    }
    for (const name of outputs) {
      cpSync(path.join(root, name), path.join(source, name), {
        recursive: true,
        filter: (file) => file !== path.join(root, '.next/cache'),
      })
    }
    dispose()
  }

  return { root, revision, repository, publish }
}
