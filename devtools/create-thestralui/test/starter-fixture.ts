import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { starterMap } from '../../../repo/build/starter-map'

export const root = path.resolve(__dirname, '../../..')
export const map = starterMap(root)
export const starterPath = map.templates.remix.dir
export const workspaceManifests = {
  config: map.manifests['thestralui/presets/v6'],
  thestralui: map.manifests.thestralui,
  vitePlugin: map.manifests['@thestralui/vite-plugin'],
  eslintPlugin: map.manifests['@thestralui/eslint-plugin'],
  core: map.manifests['thestralui/styling'],
}
export const readManifest = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'))

export function createStarterSource(tempDir: string) {
  const source = path.join(tempDir, 'template source')
  fs.mkdirSync(source)
  const git = (...args: string[]) => execFileSync('git', args, { cwd: source })
  git('init', '--initial-branch=main')
  // Use the real source layout independently of the paths bundled into the CLI.
  const paths = [
    ...Object.values(map.manifests),
    ...Object.values(map.templates).flatMap(({ dir, patches }) => [
      dir,
      ...(patches ?? []),
    ]),
  ]
  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...paths],
    {
      cwd: root,
      encoding: 'utf8',
    }
  )
    .split('\0')
    .filter(Boolean)
  for (const file of files) {
    const output = path.join(source, file)
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.copyFileSync(path.join(root, file), output)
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
