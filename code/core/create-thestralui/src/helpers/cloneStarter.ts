import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { templates } from '../templates'

// Library packages can have different versions at the selected ref.
const workspaceManifests: Record<string, string> = {
  thestralui: 'code/ui/thestralui/package.json',
  '@thestralui/config': 'code/core/config/package.json',
  '@thestralui/core': 'code/core/core/package.json',
  '@thestralui/vite-plugin': 'code/compiler/vite-plugin/package.json',
  '@thestralui/eslint-plugin': 'code/core/eslint-plugin/package.json',
}

const git = (args: string[], cwd?: string) => {
  console.info('$ git', ...args)
  return execFileSync('git', args, {
    stdio: process.env.DEBUG ? 'inherit' : 'ignore',
    cwd,
  })
}

export const cloneStarter = async (
  template: (typeof templates)[number],
  resolvedProjectPath: string,
  projectName: string
) => {
  const repo = template.repo
  const checkout = await mkdtemp(join(tmpdir(), 'thestralui-starter-'))
  try {
    const clone = [
      'clone',
      '--depth',
      '1',
      '--filter=blob:none',
      '--sparse',
      '--no-checkout',
      '--',
    ]
    try {
      git([...clone, repo.url, checkout])
    } catch (error) {
      if (!repo.sshFallback) throw error
      console.info('HTTPS failed. Trying SSH.')
      git([...clone, repo.sshFallback, checkout])
    }

    git(
      [
        'sparse-checkout',
        'set',
        '--no-cone',
        `/${repo.dir}/`,
        ...Object.values(workspaceManifests).map((file) => '/' + file),
        ...(template.patches ?? []).map((file) => '/' + file),
      ],
      checkout
    )
    git(['fetch', '--depth', '1', '--', 'origin', repo.ref], checkout)
    git(['checkout', '--detach', 'FETCH_HEAD'], checkout)

    const starter = join(checkout, repo.dir)
    const directories = ['', ...(template.workspaceDirs ?? [])]
    const manifests = await Promise.all(
      directories.map(async (dir) => {
        const file = join(starter, dir, 'package.json')
        return { file, pkg: JSON.parse(await readFile(file, 'utf8')) }
      })
    )
    const localNames = new Set(manifests.slice(1).map(({ pkg }) => pkg.name))
    manifests[0].pkg.name = projectName
    for (const { file, pkg } of manifests) {
      for (const deps of [
        pkg.dependencies,
        pkg.devDependencies,
        pkg.peerDependencies,
        pkg.optionalDependencies,
      ]) {
        for (const [name, spec] of Object.entries(deps ?? {})) {
          if (spec !== 'workspace:*' || localNames.has(name)) continue
          const source = workspaceManifests[name]
          if (!source)
            throw new Error(`Unknown workspace dependency ${name} in ${repo.dir}`)
          const released = JSON.parse(await readFile(join(checkout, source), 'utf8'))
          if (released.name !== name || !released.version)
            throw new Error(`Invalid workspace manifest at ${source}`)
          const version =
            template.releaseVersion ??
            (template.workspaceDirs ? released.version : `^${released.version}`)
          deps[name] =
            name === 'thestralui' ? `npm:@thestralui/thestralui@${version}` : version
        }
      }
      await writeFile(file, JSON.stringify(pkg, null, 2) + '\n')
    }
    for (const file of template.patches ?? []) {
      await mkdir(dirname(join(starter, file)), { recursive: true })
      await cp(join(checkout, file), join(starter, file))
    }

    console.info(`Copying ${template.title} into ${projectName}...`)
    await mkdir(dirname(resolvedProjectPath), { recursive: true })
    await mkdir(resolvedProjectPath)
    try {
      await cp(starter, resolvedProjectPath, { recursive: true })
    } catch (error) {
      await rm(resolvedProjectPath, { recursive: true, force: true })
      throw error
    }
  } finally {
    await rm(checkout, { recursive: true, force: true })
  }
}

export { workspaceManifests }
