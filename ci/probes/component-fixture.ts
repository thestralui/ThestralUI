import { cp, mkdir, mkdtemp, rm, symlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'

export async function withComponentFixture(
  gate: string,
  inspect: (root: string) => Promise<void>
) {
  const repo = resolve(import.meta.dir, '../..')
  // Vitest allows /@fs imports from its workspace root. Keep the copy inside
  // that workspace so vi.importActual can load the real Reanimated sources
  // behind the node_modules symlink.
  const temp = join(repo, 'tmp')
  await mkdir(temp, { recursive: true })
  const root = await mkdtemp(join(temp, gate + '-'))
  try {
    const workspace = 'tests/components'
    await cp(join(repo, workspace), join(root, workspace), {
      recursive: true,
      filter: (file) => !file.endsWith('/node_modules'),
    })
    await mkdir(join(root, 'ci/probes'), { recursive: true })
    await mkdir(join(root, 'apps'), { recursive: true })
    await mkdir(join(root, 'repo/ci'), { recursive: true })
    await mkdir(join(root, 'tests/support'), { recursive: true })
    for (const path of [
      'node_modules',
      'tsconfig.json',
      'repo/ci/lib',
      `ci/probes/${gate}.gate.ts`,
      'packages',
      'tests/support/vite-plugin-internal',
      'tests/support/config-default',
      'devtools',
    ]) {
      await symlink(join(repo, path), join(root, path))
    }
    await inspect(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
