import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { prepareWeb, verifyWebScreens, webCases } from './web'

test('a visible but unhydrated production screen fails the consumer check', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'pkg-integrity-web-test-'))
  const broken = join(dir, 'unhydrated')
  const html = '<span data-testid="packed-screen">Packed 0</span>'
  try {
    await writeFile(
      join(dir, 'index.html'),
      html +
        "<button onclick=\"document.querySelector('span').textContent='Packed 1'\">Increment</button>"
    )
    await mkdir(broken)
    await writeFile(join(broken, 'index.html'), html + '<button>Increment</button>')
    // settle first: bun's expect().rejects slows Playwright's in-process I/O ~10x
    const failure = await verifyWebScreens([dir, broken]).then(
      () => undefined,
      (error: unknown) => error
    )
    expect(failure).toBeInstanceOf(Error)
    expect((failure as Error).message).toMatch(/unhydrated must update after the click/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}, 30_000)

test('a minimum-version consumer rejects a lock pinned to the wrong React boundary', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pkg-integrity-web-lock-test-'))
  try {
    const fixture = join(root, 'tests/consumers/web')
    const variant = webCases[0]
    for (const folder of ['shared', variant.framework, 'locks']) {
      await mkdir(join(fixture, folder), { recursive: true })
    }
    const name = variant.id + '.json'
    const lockFile = join(fixture, 'locks', name)
    const lock = JSON.parse(
      await readFile(join(process.cwd(), 'tests/consumers/web/locks', name), 'utf8')
    )
    const run = () => prepareWeb(root, join(root, 'consumer'), variant)
    await writeFile(lockFile, JSON.stringify(lock))
    await run()
    lock.packages[''].dependencies.react = '19.3.1'
    await writeFile(lockFile, JSON.stringify(lock))
    await expect(run()).rejects.toThrow('lock mismatch for react')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
