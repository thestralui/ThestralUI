import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const requiredComponent =
  'packages/ui/src/components/actions/button/button.parts.tsx'
export const libraryDirs = [
  'packages',
  'devtools',
  'devtools/bundlers',
  'devtools/cli',
  'devtools/compiler',
  'devtools/editor',
  'devtools/package-build',
  'tests/compiler',
  'packages/platforms',
  'packages/integrations/environment',
  'packages/integrations/input',
  'packages/integrations/motion',
  'packages/integrations/overlay',
  'packages/integrations/rendering',
  'packages/integrations/styling',
  'packages/integrations/system-ui',
  'packages/content',
  'packages/content/fonts',
]
const testDir =
  /^(?:__tests__|__fixtures__|tests?|fixtures?|examples?|node_modules|dist|types)$/

export function styleFiles(root: string, cssOnly = false) {
  const files: string[] = []
  function collect(dir: string, css: boolean) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = dir + '/' + entry.name
      if (entry.isDirectory() && !testDir.test(entry.name)) collect(path, css)
      if (
        entry.isFile() &&
        (entry.name.endsWith('.css') ||
          (!css &&
            /\.[cm]?[jt]sx?$/.test(entry.name) &&
            !/\.(?:d|test(?:-d)?|spec)\.[cm]?[jt]sx?$/.test(entry.name)))
      )
        files.push(path)
    }
  }
  for (const familyDir of libraryDirs) {
    for (const pkg of readdirSync(join(root, familyDir), { withFileTypes: true })) {
      if (!pkg.isDirectory()) continue
      const pkgDir = familyDir + '/' + pkg.name
      for (const entry of readdirSync(join(root, pkgDir), { withFileTypes: true })) {
        const path = pkgDir + '/' + entry.name
        if (entry.isDirectory() && entry.name === 'src') collect(path, cssOnly)
        else if (entry.isDirectory() && ['css', 'full', 'files'].includes(entry.name))
          collect(path, true)
        else if (entry.isFile() && entry.name.endsWith('.css')) files.push(path)
      }
    }
  }
  for (const path of [
    requiredComponent,
    'packages/platforms/web/src/styling/reset.css',
  ]) {
    if (
      !existsSync(join(root, path)) ||
      ((!cssOnly || path.endsWith('.css')) && !files.includes(path))
    )
      throw Error('Required style target missing: ' + path)
  }
  return files.sort()
}
