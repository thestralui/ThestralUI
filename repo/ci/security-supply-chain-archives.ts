import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { discoverPublicWorkspacePackages } from '../release/v3-release-dry-run-lib'
import { planArchives, sealArchives } from './lib/security-supply-chain-archives'

async function run() {
  const [stage, dir] = process.argv.slice(2)
  assert(
    dir && (stage === 'plan' || stage === 'seal'),
    'Expected plan or seal and a directory'
  )
  const root = process.cwd()
  const packages = await discoverPublicWorkspacePackages(root)
  const result =
    stage === 'plan'
      ? planArchives(root, packages, dir)
      : sealArchives(root, packages, dir, JSON.parse(readFileSync(0, 'utf8')))
  process.stdout.write(JSON.stringify(result))
}

void run()
