import { execFileSync } from 'node:child_process'
import { afterEach, expect, it, vi } from 'vitest'
import { cloneStarter } from '../src/helpers/cloneStarter'
import { map } from './starter-fixture'

vi.mock('node:child_process', () => ({ execFileSync: vi.fn() }))
afterEach(() => vi.unstubAllEnvs())

it('passes the CI branch to Git as one argument without a shell', async () => {
  const branch = 'feature/review notes'
  vi.stubEnv('THESTRALUI_STARTER_REF', branch)
  const { createTemplates } = await import('../src/templates')
  const templates = createTemplates(map)
  vi.mocked(execFileSync).mockImplementation((_file, args) => {
    if (Array.isArray(args) && args[0] === 'fetch') throw new Error('Invalid ref')
    return Buffer.alloc(0)
  })

  await expect(
    cloneStarter(templates[0], '/unused-fixture-path', 'fixture')
  ).rejects.toThrow('Invalid ref')
  expect(execFileSync).toHaveBeenCalledWith(
    'git',
    ['fetch', '--depth', '1', '--', 'origin', branch],
    {
      cwd: expect.stringContaining('starter'),
      stdio: 'ignore',
    }
  )
})
