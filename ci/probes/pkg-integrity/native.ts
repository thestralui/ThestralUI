import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cp, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const packed = ['thestralui', '@thestralui/core', '@thestralui/ui', '@thestralui/native']
export const nativeCases = [
  { id: 'native-min', react: '19.1.0', native: '0.81.0', packed },
  { id: 'native-max', react: '19.3.1', native: '0.88.1', packed },
]
type NativeCase = (typeof nativeCases)[number]

export async function prepareNative(root: string, cwd: string, variant: NativeCase) {
  const src = join(root, 'tests/consumers/native')
  await cp(join(src, 'app'), cwd, { recursive: true })
  const lock = await readFile(join(src, 'locks', variant.id + '.json'), 'utf8')
  const manifest = JSON.parse(lock).packages['']
  assert.equal(manifest.dependencies.react, variant.react)
  assert.equal(manifest.dependencies['react-native'], variant.native)
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({ ...manifest, private: true })
  )
  await writeFile(join(cwd, 'package-lock.json'), lock)
}

export function runNative(cwd: string, variant: NativeCase) {
  const options = {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, THESTRALUI_TARGET: 'native' },
  } as const
  const bin = join(cwd, 'node_modules/.bin')
  execFileSync(join(bin, 'tsc'), ['--noEmit'], options)
  execFileSync(join(bin, 'jest'), ['--runInBand', 'render.cjs'], options)
  execFileSync('node', ['metro.cjs', ...variant.packed], options)
}
