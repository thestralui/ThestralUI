import { existsSync } from 'node:fs'
import { reviewedCanary } from '../../repo/release/lib/canary-lock'
import { isDeepStrictEqual } from 'node:util'
import {
  DEPENDENCY_FIELDS,
  isThestralUIPackage,
} from '../../repo/release/v3-release-dry-run-lib'
import {
  digest,
  packageParts,
  readLock,
  readManifest,
  resolveKey,
} from '../../repo/ci/lib/production-dependencies'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

export default {
  name: 'dependency-integrity',
  description:
    'Verify manifest/lock agreement, strong registry digests and workspace ownership of ThestralUI names.',
  async run() {
    const root = process.cwd()
    const lock = readLock(root)
    const violations: Violation[] = []
    const add = (path: string, rule: string, snippet: string) =>
      violations.push({ path, rule, snippet })
    if (
      lock.lockfileVersion !== 3 ||
      !Object.keys(lock.packages).length ||
      !Object.hasOwn(lock.workspaces, '')
    )
      throw Error('Expected a nonempty Bun v3 workspace lock')
    const normalizedOverrides = Object.fromEntries(
      Object.entries(lock.overrides ?? {}).map(([name, value]) => [
        name,
        typeof value === 'object' &&
        Object.keys(value).length === 1 &&
        Object.hasOwn(value, '.')
          ? value['.']
          : value,
      ])
    )
    if (!isDeepStrictEqual(readManifest('.').overrides ?? {}, normalizedOverrides))
      add('package.json', 'locked-overrides', 'overrides')
    for (const [dir, locked] of Object.entries(lock.workspaces)) {
      const manifest = readManifest(dir || '.')
      const path = dir ? dir + '/package.json' : 'package.json'
      if (manifest.name !== locked.name || (dir && manifest.version !== locked.version))
        add(
          path,
          'locked-identity',
          JSON.stringify([locked.name, locked.version, manifest.name, manifest.version])
        )
      for (const field of DEPENDENCY_FIELDS) {
        if (!isDeepStrictEqual(manifest[field] ?? {}, locked[field] ?? {}))
          add(path, 'locked-dependencies', field)
        for (const [name, spec] of Object.entries(manifest[field] ?? {})) {
          if (
            isThestralUIPackage(name) &&
            !resolveKey(lock, dir ? manifest.name! : '', name)
          )
            add(path, 'missing-scoped-resolution', [field, name, spec].join(' '))
          if (/^npm:(?:@thestralui\/|thestralui@)/.test(spec))
            add(path, 'scoped-registry-alias', [field, name, spec].join(' '))
        }
      }
      if (
        dir &&
        lock.packages[manifest.name!]?.[0] !== manifest.name + '@workspace:' + dir
      )
        add(path, 'workspace-resolution', String(manifest.name))
    }
    for (const [key, entry] of Object.entries(lock.packages)) {
      const [id, url, , sri] = entry
      const split = id.lastIndexOf('@')
      const name = id.slice(0, split)
      const alias = packageParts(key).at(-1)!
      if (id.includes('@workspace:')) {
        const path = id.slice(id.indexOf('@workspace:') + 11)
        if (entry.length !== 1 || alias !== name || lock.workspaces[path]?.name !== name)
          add('bun.lock', 'workspace-resolution', key + ' ' + id)
        continue
      }
      for (const field of DEPENDENCY_FIELDS) {
        for (const [dep, spec] of Object.entries(entry[2]?.[field] ?? {})) {
          if (isThestralUIPackage(dep) && !resolveKey(lock, key, dep))
            add(
              'bun.lock',
              'missing-scoped-resolution',
              [key, field, dep, spec].join(' ')
            )
          if (/^npm:(?:@thestralui\/|thestralui@)/.test(spec))
            add('bun.lock', 'scoped-registry-alias', [key, field, dep, spec].join(' '))
        }
      }
      if (isThestralUIPackage(alias) || isThestralUIPackage(name))
        add('bun.lock', 'scoped-registry-resolution', JSON.stringify([key, id, url, sri]))
      if (!digest(sri)) add('bun.lock', 'registry-integrity', key + ' ' + id)
      if (
        typeof url !== 'string' ||
        (url && !/^https:\/\/registry\.npmjs\.org\//.test(url)) ||
        !/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.+-]+)?$/.test(id.slice(split + 1))
      )
        add('bun.lock', 'registry-source', key + ' ' + id + ' ' + url)
    }
    if (
      existsSync('tests/packed-consumers/v3-canary/package.json') ||
      lock.workspaces['tests/packed-consumers/v3-canary']
    )
      await reviewedCanary(root, lock)
    return {
      violations,
      notes: [
        `Checked ${Object.keys(lock.workspaces).length} workspace manifests and ${Object.keys(lock.packages).length} resolutions.`,
      ],
    }
  },
} satisfies Gate
