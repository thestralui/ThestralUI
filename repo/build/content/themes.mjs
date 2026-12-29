import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../../..')
const dir = join(root, 'code/core/themes')
const destination = join(root, 'packages/content/themes/src/generated.ts')
const stage = () =>
  execFileSync('bun', [join(root, 'repo/build/package-sources.ts'), 'themes'])
stage()
const temp = await mkdtemp(join(tmpdir(), 'thestralui-themes-'))
try {
  const generated = join(temp, 'theme-output.ts')
  execFileSync(
    'node',
    [
      createRequire(join(dir, 'package.json')).resolve('@thestralui/cli'),
      'generate-themes',
      join(dir, 'src/themes.generate.ts'),
      generated,
    ],
    { cwd: temp }
  )
  execFileSync(join(root, 'node_modules/.bin/oxfmt'), [
    '-c',
    join(root, '.oxfmtrc.jsonc'),
    generated,
  ])
  if (process.argv.includes('--check')) {
    if (!(await readFile(generated)).equals(await readFile(destination))) {
      throw Error('src/generated.ts is stale. Run bun run generate in code/core/themes.')
    }
  } else {
    await copyFile(generated, destination)
    stage()
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
