import assert from 'node:assert/strict'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import gate from './renderer-integrity.gate'
import { proveGateRejection, runCanaryProbe } from './self-test'

const root = await mkdtemp(join(tmpdir(), 'thestralui-privacy-'))
try {
  const workspace = 'code/ui/components-test'
  const dir = join(root, workspace)
  await mkdir(dir, { recursive: true })
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir')
  await symlink(resolve('code/core'), join(root, 'code/core'), 'dir')
  await symlink(resolve('code/packages'), join(root, 'code/packages'), 'dir')
  await copyFile(join(workspace, 'package.json'), join(dir, 'package.json'))
  const name = 'RendererIntegrity.web.test.tsx'
  const clean = await readFile(join(workspace, name), 'utf8')
  await writeFile(join(dir, name), clean)
  const before = await runCanaryProbe(() => gate.run(root))
  const seeded = clean.replace(
    '<Text>{label}</Text>',
    '<Text data-private={label}>{label}</Text>'
  )
  assert.notEqual(clean, seeded, 'Could not seed a confidential DOM attribute')
  await writeFile(join(dir, name), seeded)
  await assert.rejects(
    gate.run(root),
    (error: unknown) =>
      error instanceof Error &&
      error.message.includes('private-render-fixture') &&
      error.message.includes('AssertionError')
  )
  const after = await runCanaryProbe(() => gate.run(root))
  proveGateRejection('renderer-integrity', before, after, /private-render-fixture/)
  assert.match(after.output, /AssertionError/)
  console.log('Production renderer gate rejected the seeded confidential attribute')
} finally {
  await rm(root, { recursive: true, force: true })
}
