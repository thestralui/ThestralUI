import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { starterMap } from '../../../../repo/build/starter-map'
import { templates } from '../src/templates'
import { workspaceManifests as released } from '../src/helpers/cloneStarter'

export const root = path.resolve(__dirname, '../../../..')
export const starterPath = templates.find(({ value }) => value === 'remix')!.repo.dir
export const workspaceManifests = {
  config: released['@thestralui/config'],
  thestralui: released.thestralui,
  vitePlugin: released['@thestralui/vite-plugin'],
}
export const readManifest = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'))

export function createStarterSource(tempDir: string) {
  const source = path.join(tempDir, 'template source')
  fs.mkdirSync(source)
  const git = (...args: string[]) => execFileSync('git', args, { cwd: source })
  git('init', '--initial-branch=main')
  // This fixture represents the source commit of the installed CLI. Stage
  // today's starter files at the paths that release used for sparse checkout.
  const current = starterMap(root)
  const paths = new Map<string, string>()
  for (const [name, file] of Object.entries(current.manifests)) {
    paths.set(file, released[name])
  }
  for (const template of templates) {
    const app = current.templates[template.value]
    paths.set(app.dir, template.repo.dir)
    for (const patch of app.patches ?? []) {
      const target = template.patches?.find(
        (file) => path.basename(file) === path.basename(patch)
      )
      if (!target) throw Error('Missing release patch ' + patch)
      paths.set(patch, target)
    }
  }
  const files = execFileSync(
    'git',
    [
      'ls-files',
      '-z',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      ...paths.keys(),
    ],
    {
      cwd: root,
      encoding: 'utf8',
    }
  )
    .split('\0')
    .filter(Boolean)
  for (const file of files) {
    const dir = [...paths.keys()].find(
      (dir) => file === dir || file.startsWith(dir + '/')
    )!
    const output = path.join(source, paths.get(dir)!, file.slice(dir.length))
    fs.mkdirSync(path.dirname(output), { recursive: true })
    if (file === dir + '/package.json') {
      const pkg = readManifest(path.join(root, file))
      for (const key of Object.keys(pkg.patchedDependencies ?? {})) {
        pkg.patchedDependencies[key] = paths.get(pkg.patchedDependencies[key])
      }
      fs.writeFileSync(output, JSON.stringify(pkg, null, 2) + '\n')
    } else {
      fs.copyFileSync(path.join(root, file), output)
    }
  }
  const commit = () => {
    git('add', '.')
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'Starter fixture'
    )
  }
  commit()
  return { source, git, commit }
}
