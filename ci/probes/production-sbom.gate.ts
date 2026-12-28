import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { graph, readLock, sha512 } from '../../repo/ci/lib/production-dependencies'
import { productionSbom } from '../../repo/ci/lib/production-sbom'
import { discoverPublicWorkspacePackages } from '../../repo/release/v3-release-dry-run-lib'
import type { Gate } from './run'
import { packWorkspace } from '../../repo/release/lib/workspace-archive'
import {
  preparedArchives,
  tarInventory,
  verifiedManifest,
} from '../../repo/ci/lib/security-supply-chain-archives'

export default {
  name: 'production-sbom',
  description:
    'Build a CycloneDX inventory from public package archives and their locked production dependencies and check licences and archive digests.',
  async run() {
    const root = process.cwd()
    const lock = readLock(root)
    const dir = mkdtempSync(join(tmpdir(), 'thestralui-sbom-'))
    try {
      const artifacts = new Map<
        string,
        { version: string; integrity: string; license?: unknown }
      >()
      const packages = await discoverPublicWorkspacePackages(root)
      const prepared = preparedArchives(root, packages)
      // Include private build inputs reachable from a published package,
      // such as the LSP binary for each supported host. Verify their actual
      // archives with the same identity, hash and licence checks.
      const inputs = packages.map(({ name, version, dir, relativeDir }) => ({
        name,
        version,
        dir,
        relativeDir,
      }))
      const names = inputs.map((pkg) => pkg.name)
      const publicNames = new Set(names)
      for (const key of graph(lock, names).keys()) {
        const [, relativeDir] = lock.packages[key]![0].split('@workspace:')
        if (!relativeDir) continue
        const { name, version } = lock.workspaces[relativeDir]!
        if (!name || !version || name !== key) throw Error('Invalid workspace: ' + key)
        if (!publicNames.has(name))
          inputs.push({ name, version, relativeDir, dir: join(root, relativeDir) })
      }
      for (const pkg of inputs) {
        const item = prepared?.packages.get(pkg.relativeDir)
        const archive = item?.archive ?? join(dir, 'package.tgz')
        if (!item) packWorkspace(pkg.dir, archive)
        const manifest = await verifiedManifest(archive, item?.inventory)
        if (manifest.name !== pkg.name || manifest.version !== pkg.version)
          throw Error('Packed identity mismatch: ' + pkg.name)
        // Check what would actually ship. A stale lock must not conceal a
        // dependency in a packed manifest or an embedded dependency tree.
        lock.workspaces[pkg.relativeDir] = manifest
        const inventory = item?.inventory ?? tarInventory(archive)
        const bundled = inventory.find((path) => path.includes('/node_modules/'))
        if (bundled)
          throw Error('Unreviewed bundled dependency in ' + pkg.name + ': ' + bundled)
        artifacts.set(pkg.name, {
          version: manifest.version,
          integrity: sha512(readFileSync(archive)),
          license: manifest.license,
        })
        if (!item) rmSync(archive)
      }
      const { bom, violations } = productionSbom(root, lock, artifacts, names)
      if (process.env.THESTRALUI_SBOM_PATH)
        writeFileSync(
          process.env.THESTRALUI_SBOM_PATH,
          JSON.stringify(bom, null, 2) + '\n'
        )
      return {
        violations,
        notes: [
          `${artifacts.size} workspace archives, ${bom.components.length} production components. Set THESTRALUI_SBOM_PATH to retain CycloneDX JSON.`,
        ],
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  },
} satisfies Gate
