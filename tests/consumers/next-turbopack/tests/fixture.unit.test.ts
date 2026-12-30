import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { expect, it } from 'vitest'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'

it('removes dead and exited server copies while preserving concurrent apps', async () => {
  const { root, dispose } = createTestWorkspace('next-fixture-')
  const cwd = join(root, 'tests/consumers/next-turbopack')
  const scratch = join(root, 'tests/.thestralui')
  const temp = join(root, 'tmp')
  const active = `next-turbopack-${process.pid}-active`
  try {
    mkdirSync(temp)
    const helper = 'repo/ci/lib/test-workspace.ts'
    cpSync(join(__dirname, '../../../..', helper), join(root, helper))
    cpSync(join(__dirname, '..'), cwd, {
      recursive: true,
      filter: (path) =>
        !basename(path).startsWith('.') &&
        !['node_modules', 'test-results'].includes(basename(path)),
    })
    // Exercise the real entry point with a disposable server that needs no port.
    writeFileSync(join(cwd, 'package.json'), '{"scripts":{"dev":"bun next.config.js"}}')
    writeFileSync(
      join(cwd, 'next.config.js'),
      "if (process.env.WAIT_FOR_SIGNAL) { setTimeout(() => process.exit(87), 8000); console.log('ready ' + process.cwd()) }"
    )
    mkdirSync(join(scratch, active), { recursive: true })

    for (const signal of [null, 'SIGINT', 'SIGHUP', 'SIGTERM'] as const) {
      const server = spawn('bun', ['tests/fixture.ts'], {
        cwd,
        env: { ...process.env, TMPDIR: temp, WAIT_FOR_SIGNAL: signal ?? '' },
      })
      const exit = once(server, 'exit')
      try {
        if (signal) {
          const [output] = await Promise.race([once(server.stdout, 'data'), exit])
          expect(String(output)).toContain('ready')
          expect(String(output)).toContain(join(temp, 'next-turbopack-'))
          expect(readdirSync(scratch)).toEqual([active])
          server.kill(signal)
        }
        const [code] = await exit
        if (signal) expect(code).not.toBe(87)
        else expect(code).toBe(0)
      } finally {
        if (server.exitCode === null && server.signalCode === null) server.kill()
      }
      expect(readdirSync(scratch)).toEqual([active])
      expect(readdirSync(temp)).toEqual([])
      // Simulate the directory left by a killed worker on the next startup.
      mkdirSync(join(scratch, `next-turbopack-${server.pid}-orphan`))
    }
  } finally {
    dispose()
  }
}, 30_000)
