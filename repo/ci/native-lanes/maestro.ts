import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { sha256File } from '../../release/v3-release-dry-run-lib'

export const maestroVersion = '2.4.0'
export const maestroDigest =
  'aea22ce67ab6718997ec990c58652ede0c2be8f10ac4799039ca3dce3390d634'
export async function verifyMaestroArchive(archive: string) {
  assert.equal(
    await sha256File(archive),
    maestroDigest,
    'Maestro archive digest mismatch'
  )
}
export function flowFiles() {
  return [
    'tests/e2e/maestro/harness/flows',
    'tests/e2e/maestro/harness/.maestro/flows',
    'tests/packed-consumers/native/device/flows',
  ].flatMap((dir) =>
    [...new Bun.Glob('*.yaml').scanSync(dir)].sort().map((file) => join(dir, file))
  )
}

if (import.meta.main) {
  const [archive, dest] = process.argv.slice(2)
  assert(archive && dest, 'Supply the pinned Maestro ZIP and a fresh tool directory')
  await verifyMaestroArchive(archive)
  mkdirSync(dest)
  execFileSync('unzip', ['-q', archive, '-d', dest])
  const bin = resolve(dest, 'maestro/bin/maestro')
  const home = resolve(dest, 'home')
  mkdirSync(home)
  const env = {
    ...process.env,
    MAESTRO_CLI_NO_ANALYTICS: '1',
    JAVA_TOOL_OPTIONS: [process.env.JAVA_TOOL_OPTIONS, '-Duser.home="' + home + '"']
      .filter(Boolean)
      .join(' '),
  }
  const command = (args: string[]) => execFileSync(bin, args, { env, encoding: 'utf8' })
  assert.equal(
    command(['--version']).trim().split(/\s+/).at(-1),
    maestroVersion,
    'Maestro version mismatch'
  )
  const flows = flowFiles()
  for (const flow of flows) command(['check-syntax', flow])
  const invalid = resolve(dest, 'invalid-command.yaml')
  try {
    writeFileSync(
      invalid,
      'appId: com.thestralui.nativecrossplatformconsumer\n---\n- nativeCrossPlatformUnknownCommand\n'
    )
    const rejected = spawnSync(bin, ['check-syntax', invalid], { env, encoding: 'utf8' })
    if (rejected.error) throw rejected.error
    assert(
      rejected.status !== null &&
        rejected.status !== 0 &&
        (rejected.stdout + rejected.stderr).includes('nativeCrossPlatformUnknownCommand'),
      'Maestro accepted an invalid command or failed before parsing'
    )
  } finally {
    unlinkSync(invalid)
  }
  console.log('Maestro ' + maestroVersion + ' parsed ' + flows.length + ' flows offline')
}
