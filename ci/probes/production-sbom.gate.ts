import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readLock, sha512 } from '../../scripts/lib/production-dependencies'
import { productionSbom } from '../../scripts/lib/production-sbom'
import { discoverPublicWorkspacePackages } from '../../scripts/v3-release-dry-run-lib'
import type { Gate } from './run'
import { packWorkspace } from '../../scripts/lib/workspace-archive'
import {
  preparedArchives,
  verifiedManifest,
} from '../../scripts/lib/security-supply-chain-archives'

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
      for (const pkg of packages) {
        const item = prepared?.packages.get(pkg.relativeDir)
        const archive = item?.archive ?? join(dir, 'package.tgz')
        if (!item) packWorkspace(pkg.dir, archive)
        const manifest = await verifiedManifest(archive, item?.inventory)
        if (manifest.name !== pkg.name || manifest.version !== pkg.version)
          throw Error('Packed identity mismatch: ' + pkg.name)
        artifacts.set(pkg.name, {
          version: manifest.version,
          integrity: sha512(readFileSync(archive)),
          license: manifest.license,
        })
        if (!item) rmSync(archive)
      }
      const { bom, violations } = productionSbom(root, lock, artifacts)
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
