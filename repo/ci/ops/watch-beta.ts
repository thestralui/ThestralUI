// Monitor publication independently of CI. A passing check does not publish
// packages. Require one version and the requested releaseSourceCommit on
// every probe before consumers update their pins.
// Usage: bun repo/ci/ops/watch-beta.ts --sha <sha> [--since <version>] [--timeout-min 60]

import { sleep } from 'bun'

// spread across the dependency graph so a partial publish cannot look complete.
const PROBE = [
  'thestralui',
  'thestralui/styling',
  'thestralui/styling',
  'thestralui/presets/v6',
  '@thestralui/themes',
  '@thestralui/cli',
  '@thestralui/core/style-grammar',
]

const args = process.argv.slice(2)
const readFlag = (name: string) => {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? undefined : args[index + 1]
}

const sha = readFlag('sha')
if (!sha) {
  console.error('usage: bun repo/ci/ops/watch-beta.ts --sha <sha> [--since <version>]')
  process.exit(2)
}
const since = readFlag('since')
const deadline = Date.now() + Number(readFlag('timeout-min') ?? 60) * 60_000
const revision = Bun.spawnSync([
  'git',
  'rev-parse',
  '--verify',
  '--end-of-options',
  sha + '^{commit}',
])
const fullSha = revision.stdout.toString().trim()
if (revision.exitCode !== 0 || !/^[0-9a-f]{40}$/.test(fullSha)) {
  console.error('Expected a local commit for --sha')
  process.exit(2)
}

function publishedVersion(name: string): string | null {
  const result = Bun.spawnSync([
    'npm',
    'view',
    name + '@beta',
    'version',
    'releaseSourceCommit',
    '--json',
  ])
  if (result.exitCode !== 0) return null
  const manifest = JSON.parse(result.stdout.toString())
  return manifest.releaseSourceCommit === fullSha && typeof manifest.version === 'string'
    ? manifest.version
    : null
}

while (Date.now() < deadline) {
  const versions = PROBE.map(publishedVersion)
  const first = versions[0]
  if (first && first !== since && versions.every((version) => version === first)) {
    console.log(`published ${first} at ${fullSha} across ${PROBE.length} probed packages`)
    process.exit(0)
  }

  console.log(
    `Waiting for beta packages from ${fullSha} (${versions.filter(Boolean).length}/${PROBE.length})`
  )
  await sleep(60_000)
}
console.error(`Timed out waiting for all beta packages from ${fullSha}`)
process.exit(1)
