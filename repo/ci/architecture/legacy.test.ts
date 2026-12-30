import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { checkLegacyReferences, legacyReferences } from './legacy'
import retired from './retired.json'

test('historical names are forbidden as roots, subpaths, aliases and escaped snippets', () => {
  for (const id of retired) {
    const name = '@thestralui/' + id
    expect(legacyReferences(name + '/feature')).toEqual([name])
    expect(legacyReferences('^' + name.replace('/', '\\/') + '$')).toEqual([name])
    expect(legacyReferences(name + '-application')).toEqual([])
  }
  for (const id of ['web', 'native', 'core', 'ui']) {
    const name = '@thestralui/' + id
    expect(legacyReferences('import type { A } from "' + name + '"')).toEqual([name])
    expect(legacyReferences(JSON.stringify("require('" + name + "')"))).toEqual([name])
    expect(legacyReferences(JSON.stringify({ dependencies: { [name]: '*' } }))).toEqual(
      []
    )
    expect(legacyReferences('import "' + name + '/feature"')).toEqual([])
  }
})

test('templates, docs, manifests, generated files and ignored build outputs are checked outside the baseline', () => {
  const root = mkdtempSync(join(tmpdir(), 'legacy-check-'))
  const paths = [
    'apps/starters/site/config.ts.template',
    'docs/guide.mdx',
    'tests/fixtures/test.jsx',
    'devtools/create-thestralui/templates/app.js',
    'packages/ui/package.json',
    'packages/ui/types/public.d.ts',
    'packages/thestralui/package.json',
    'apps/harness/registry.json',
  ]
  const historical = [
    'devtools/cli/src/package-migration/routes.ts',
    'devtools/cli/tests/package-migration/fixtures.json',
    'docs/reference/guides/migrating-packages.mdx',
  ]
  const built = [
    'packages/ui/dist/esm/index.native.js',
    'packages/ui/types/public.d.ts.map',
    'packages/thestralui/types/entries/sheet.js',
  ]
  const specifier = '@thestralui/' + retired[0]
  try {
    for (const path of [...paths, ...historical, ...built]) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), JSON.stringify({ specifier }))
    }
    expect(checkLegacyReferences(root, [...paths, ...historical])).toEqual(
      [...paths, ...built].map((path) => path + ' | retired reference | ' + specifier)
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
