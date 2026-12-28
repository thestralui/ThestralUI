import { spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { proveGateRejection } from './self-test'

const dir = await mkdtemp(join(tmpdir(), 'thestralui-p0-cli-'))
const source = resolve('code/core/cli')
try {
  await cp(join(source, 'src'), join(dir, 'src'), { recursive: true })
  await cp(join(source, 'package.json'), join(dir, 'package.json'))
  await mkdir(join(dir, 'tests'))
  const suite = 'tests/buildOutputAround.test.ts'
  await cp(join(source, suite), join(dir, suite))
  await symlink(resolve('node_modules'), join(dir, 'node_modules'), 'dir')
  const run = () => {
    const child = spawnSync('bun', ['run', 'test', suite], {
      cwd: dir,
      encoding: 'utf8',
    })
    if (child.error) throw child.error
    return { status: child.status, output: child.stdout + child.stderr }
  }
  const clean = run()
  const target = join(dir, 'src/build.ts')
  const original = await readFile(target, 'utf8')
  await writeFile(target, original.replace("'.web.$1'", "'.other.$1'"))
  proveGateRejection('p0-fixes', clean, run(), /ENOENT[^\n]*App\.web\.tsx/)
} finally {
  await rm(dir, { recursive: true, force: true })
}
