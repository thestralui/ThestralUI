import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import type { Gate } from './run'

export function buildNextFixture(
  root: string,
  options: { cwd: string; env: NodeJS.ProcessEnv; stdio: 'inherit' }
) {
  execFileSync(
    'node',
    [
      join(root, 'code/core/cli/dist/index.cjs'),
      'build',
      '--target',
      'web',
      './app/foundations',
      '--',
      'node',
      require.resolve('next/dist/bin/next'),
      'build',
      '--webpack',
    ],
    options
  )
}

export default {
  name: 'visual-regression-next',
  description:
    'Verify production Next hydration, server-only script bytes and initial HTML.',
  async run() {
    const root = process.cwd()
    const fixture = await mkdtemp(join(tmpdir(), 'thestralui-next-'))
    try {
      await cp(join(root, 'repo/ci/probes/fixtures/next'), fixture, {
        recursive: true,
        filter: (source) => basename(source) !== 'node_modules',
      })
      await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'), 'dir')
      const options = {
        cwd: fixture,
        env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
        stdio: 'inherit' as const,
      }
      buildNextFixture(root, options)
      const socket = createServer()
      socket.listen(0, '127.0.0.1')
      await once(socket, 'listening')
      const address = socket.address()
      if (!address || typeof address === 'string') throw Error('Expected a TCP port')
      const closed = once(socket, 'close')
      socket.close()
      await closed
      execFileSync('node', [require.resolve('@playwright/test/cli'), 'test'], {
        ...options,
        env: { ...options.env, VISUAL_REGRESSION_NEXT_PORT: String(address.port) },
      })
      return {
        violations: [],
        notes: ['Production Next contract and seeded violations passed.'],
      }
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  },
} satisfies Gate
