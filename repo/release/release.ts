import fs, { ensureDir, writeJSON } from 'fs-extra'
import * as proc from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path, { join } from 'node:path'
import { promisify } from 'node:util'
import pMap from 'p-map'
import prompts from 'prompts'

import { ensureNpmAuthentication } from './release-npm-auth'
import {
  publishedPackageName,
  releaseNpmEnvironment,
  releaseRegistry,
} from './release-npm-registry'
import { retryTransientPublish } from './release-publish-retry'
import { computePublishTag } from './release-publish-tag'
import { spawnify } from '../build/spawnify'
import { discoverWorkspaces } from '../build/workspaces'
import {
  publishCommand,
  sha256File,
  type PackedArtifact,
  type ReleasePreviewReport,
} from './v3-release-dry-run-lib'

process.setMaxListeners(50)
process.stdout.setMaxListeners(50)
process.stderr.setMaxListeners(50)

// --resume would be cool here where it stores the last failed step somewhere and tries resuming

const exec = promisify(proc.exec)
const execFile = promisify(proc.execFile)
export const spawn = proc.spawn

// for failed publishes that need to re-run
const reRun = process.argv.includes('--rerun')
const rePublish = reRun || process.argv.includes('--republish')
const shouldFinish = process.argv.includes('--finish')

// convenience flags
const skipAll = process.argv.includes('--skip-all')
const undocumented = process.argv.includes('--undocumented')

const canary = process.argv.includes('--canary')
const isRC = process.argv.includes('--rc')
const isBeta = process.argv.includes('--beta')
// the prerelease channel requested via flag (null for stable / canary releases)
const requestedChannel = isBeta ? 'beta' : isRC ? 'rc' : null

// explicit dist-tag override: `--tag <name>`. always wins over version-based
// detection (the escape hatch for publishing to an arbitrary tag).
const explicitTagIdx = process.argv.indexOf('--tag')
const explicitTag =
  explicitTagIdx !== -1 ? (process.argv[explicitTagIdx + 1] || '').trim() : undefined
const explicitVersionIdx = process.argv.indexOf('--version')
const explicitVersion =
  explicitVersionIdx !== -1
    ? (process.argv[explicitVersionIdx + 1] || '').trim()
    : undefined

if (
  explicitVersion !== undefined &&
  !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(explicitVersion)
) {
  throw new Error(`Invalid release version: ${explicitVersion || '(empty)'}`)
}

const skipVersion = shouldFinish || rePublish || process.argv.includes('--skip-version')
const shouldPatch = process.argv.includes('--patch')
const shouldMinor = process.argv.includes('--minor')
const shouldMajor = process.argv.includes('--major')
const dirty =
  shouldFinish || rePublish || undocumented || process.argv.includes('--dirty')
const skipPublish = process.argv.includes('--skip-publish')
const skipTest =
  canary ||
  shouldFinish ||
  rePublish ||
  skipAll ||
  process.argv.includes('--skip-test') ||
  process.argv.includes('--skip-tests')
const skipNativeTests =
  process.argv.includes('--skip-native-test') ||
  process.argv.includes('--skip-native-tests')
const skipChecks =
  canary || rePublish || skipAll || process.argv.includes('--skip-checks')
const skipRequestedBuild = skipAll || process.argv.includes('--skip-build')
const skipBuild = shouldFinish || rePublish || skipRequestedBuild
const buildFast = canary || process.argv.includes('--build-fast')
const planOnly = process.argv.includes('--plan-only')
const dryRun = planOnly || process.argv.includes('--dry-run')
const thestraluiGitUser = process.argv.includes('--thestralui-git-user')
const isCI = shouldFinish || rePublish || undocumented || process.argv.includes('--ci')
const skipFinish =
  canary || rePublish || skipAll || undocumented || process.argv.includes('--skip-finish')
const skipPush = process.argv.includes('--skip-push')
const forcePublishAll = process.argv.includes('--force-publish-all')

const curVersion = discoverWorkspaces().find((pkg) => pkg.name === 'thestralui')?.manifest
  .version
if (typeof curVersion !== 'string') throw Error('Missing thestralui workspace version')

async function getLastReleaseRef(): Promise<string | null> {
  if (process.env.RELEASE_BASE_REF) {
    return process.env.RELEASE_BASE_REF
  }

  // find the most recent baseline: either a v* tag or a canary commit
  let tagRef: { ref: string; date: number } | null = null
  let canaryRef: { ref: string; date: number } | null = null

  try {
    const { stdout } = await exec(`git describe --tags --match 'v*' --abbrev=0`)
    const tag = stdout.trim()
    const { stdout: dateStr } = await exec(`git log -1 --format=%ct ${tag}`)
    tagRef = { ref: tag, date: Number(dateStr.trim()) }
  } catch {
    // A checkout may have no stable release tag.
  }

  try {
    const { stdout } = await exec(`git log --grep='^canary' --format='%H %ct' -1`)
    const [hash, dateStr] = stdout.trim().split(' ')
    if (hash) {
      canaryRef = { ref: hash, date: Number(dateStr) }
    }
  } catch {
    // A checkout may have no canary commit.
  }

  if (!tagRef && !canaryRef) return null
  if (!tagRef) return canaryRef!.ref
  if (!canaryRef) return tagRef.ref
  // use whichever is more recent
  return canaryRef.date > tagRef.date ? canaryRef.ref : tagRef.ref
}

async function hasSourceChanges(dir: string, tag: string): Promise<boolean> {
  try {
    await exec(`git diff --quiet ${tag} HEAD -- ${dir}/src/`)
    return false
  } catch {
    // non-zero exit = there are changes
    return true
  }
}

// Detect the current prerelease channel, if any (e.g. 2.0.0-rc.34 or 3.0.0-beta.5).
// Strip any canary timestamp suffix first so a canary of X.Y.Z isn't mistaken
// for a channel prerelease.
const curVersionStripped = curVersion.replace(/-\d{10,}$/, '')
const channelMatch = curVersionStripped.match(/^(\d+\.\d+\.\d+)-([a-z]+)\.(\d+)$/i)
const currentChannel = channelMatch ? channelMatch[2].toLowerCase() : null
const currentChannelBase = channelMatch ? channelMatch[1] : null
const currentChannelNumber = channelMatch ? Number.parseInt(channelMatch[3], 10) : 0

const nextVersion = (() => {
  if (rePublish) {
    return curVersion
  }

  if (explicitVersion) {
    return explicitVersion
  }

  if (canary) {
    return `3.0.0-0.canary.${Date.now()}`
  }

  // prerelease channel mode (--rc / --beta): bump within the channel or start it
  if (requestedChannel) {
    if (currentChannel === requestedChannel && currentChannelBase) {
      // already on this channel, bump the channel number
      return `${currentChannelBase}-${requestedChannel}.${currentChannelNumber + 1}`
    }
    // switching channels (rc -> beta) or coming from a canary: start the channel
    // at .0 on the current base version (e.g. canary of X.Y.Z -> X.Y.Z-beta.0)
    const baseVersion = curVersion.replace(/-.*$/, '') // strip any existing prerelease
    const isCanaryOfCurrent = /-\d+$/.test(curVersion)
    if (isCanaryOfCurrent || currentChannel) {
      return `${baseVersion}-${requestedChannel}.0`
    }
    // coming from a stable version - the base is ambiguous, set via prompt
    return null
  }

  // promoting a prerelease to stable: use the base version (e.g. 2.0.0-rc.34 -> 2.0.0)
  if (currentChannel && currentChannelBase) {
    return currentChannelBase
  }

  let plusVersion = skipVersion ? 0 : 1
  const patchAndCanary = curVersion.split('.')[2]
  const [patch, lastCanary] = patchAndCanary.split('-')
  // if were publishing another canary no bump version
  if (lastCanary && canary) {
    plusVersion = 0
  }
  const curMajor = +curVersion.split('.')[0] || 1
  const curMinor = +curVersion.split('.')[1] || 0
  if (shouldMajor) {
    return `${curMajor + plusVersion}.0.0`
  }
  if (shouldMinor || !shouldPatch) {
    return `${curMajor}.${curMinor + plusVersion}.0`
  }
  const next = `${curMajor}.${curMinor}.${+patch + plusVersion}`

  return next
})()

const sleep = (ms: number) => {
  console.info(`Sleeping ${ms}ms`)
  return new Promise((res) => {
    setTimeout(res, ms)
  })
}

if (!skipVersion) {
  console.info('Current:', curVersion, '\n')
} else {
  console.info(`Re-releasing ${curVersion}`)
}

const currentBranch = (await exec(`git rev-parse --abbrev-ref HEAD`)).stdout.trim()
const isMain = currentBranch === 'main'

async function run() {
  try {
    const registry = releaseRegistry()
    const npmEnv = releaseNpmEnvironment()
    const viewPackage = async (specifier: string, field: string) => {
      try {
        const { stdout } = await execFile(
          'npm',
          ['view', specifier, field, '--json', '--prefer-online', '--registry', registry],
          { env: npmEnv }
        )
        return stdout.trim() ? JSON.parse(stdout) : null
      } catch (error) {
        if (/\bE404\b|404 Not Found/i.test(String(error))) return null
        throw error
      }
    }
    let version = curVersion

    // ensure we are up to date
    // ensure we are on main (skip branch check for canary releases, channel
    // prereleases like --beta/--rc which cut from their own branch, dry runs,
    // and CI where the workflow already checked out the intended ref)
    if (!canary && !rePublish && !dryRun && !requestedChannel && !process.env.CI) {
      if (!isMain) {
        throw new Error(`Not on main`)
      }
    }
    if (!dirty && !rePublish && !shouldFinish && !canary && !dryRun) {
      await spawnify(`git pull --rebase origin ${currentBranch}`)
    }

    const allPackageJsons = discoverWorkspaces()
      .filter(
        ({ lane, manifest }) =>
          (lane === 'regular' || lane === 'private') && !manifest.skipPublish
      )
      .flatMap(({ name, root: cwd, manifest: json, relativeDir: directory }) => {
        const item = { name, cwd, json, path: path.join(cwd, 'package.json'), directory }
        if (!json.alsoPublishAs) return [item]
        console.info(` ${name}: Also publishing as ${json.alsoPublishAs.join(', ')}`)
        return [
          item,
          ...json.alsoPublishAs.map((name: string) => ({
            ...item,
            json: { ...json, name },
            name,
          })),
        ]
      })

    const packageJsons = allPackageJsons
      .filter(({ json }) => !json.private)
      // slow things last
      .sort((a) => {
        if (a.name.includes('font-') || a.name.includes('-icons')) {
          return 1
        }
        return -1
      })

    if (!shouldFinish) {
      console.info(
        `Publishing in order:\n\n${packageJsons.map((x) => x.name).join('\n')}`
      )
    }

    async function checkDistDirs() {
      await Promise.all(
        packageJsons.map(async ({ cwd, json }) => {
          const distDir = join(cwd, 'dist')
          if (!json.scripts || !json.scripts.build || json.scripts.build === 'true') {
            return
          }
          if (!(await fs.pathExists(distDir))) {
            console.warn('no dist dir!', distDir)
            process.exit(1)
          }
        })
      )
    }

    // ensure right user
    if (thestraluiGitUser && !dryRun) {
      await spawnify(`git config --global user.name 'ThestralUI'`)
      await spawnify(
        `git config --global user.email 'thestralui@users.noreply.github.com`
      )
    }

    // get version
    if (!shouldFinish) {
      let answer: { version: string }

      if (explicitVersion || isCI || skipVersion) {
        if (!nextVersion) {
          throw new Error(
            `Cannot compute a ${requestedChannel} version from a stable base (${curVersion}) non-interactively.\n` +
              `Run without --ci to pick the base, or bump to a canary/${requestedChannel} version first.`
          )
        }
        answer = { version: nextVersion }
      } else if (requestedChannel && currentChannel !== requestedChannel) {
        // Starting a new prerelease channel - prompt for which base version to use
        const baseVersion = curVersion.replace(/-.*$/, '') // strip any existing prerelease
        const [major, minor, patch] = baseVersion.split('.').map(Number)

        // check if current version is a canary (has prerelease suffix like -1234567)
        const isCanaryOfCurrent = /-\d+$/.test(curVersion)

        const channelChoices =
          isCanaryOfCurrent || currentChannel
            ? [
                // canary/other-channel of X.Y.Z -> offer X.Y.Z-<channel>.0
                {
                  title: `${major}.${minor}.${patch}-${requestedChannel}.0`,
                  value: `${major}.${minor}.${patch}-${requestedChannel}.0`,
                },
              ]
            : [
                {
                  title: `${major}.${minor + 1}.0-${requestedChannel}.0 (next minor)`,
                  value: `${major}.${minor + 1}.0-${requestedChannel}.0`,
                },
                {
                  title: `${major}.${minor}.${patch + 1}-${requestedChannel}.0 (next patch)`,
                  value: `${major}.${minor}.${patch + 1}-${requestedChannel}.0`,
                },
                {
                  title: `${major + 1}.0.0-${requestedChannel}.0 (next major)`,
                  value: `${major + 1}.0.0-${requestedChannel}.0`,
                },
              ]

        const channelAnswer = await prompts({
          type: 'select',
          name: 'version',
          message: `Which version to release as ${requestedChannel}?`,
          choices: channelChoices,
        })

        answer = channelAnswer
      } else {
        answer = await prompts({
          type: 'text',
          name: 'version',
          message: 'Version?',
          initial: nextVersion ?? undefined,
        })
      }

      version = answer.version
      console.info('Next:', version, '\n')
    }

    // resolve + validate the npm dist-tag up front, so a prerelease can never
    // slip onto `latest`, and so --dry-run can print the exact publish plan.
    // throws loudly for an unrecognized prerelease instead of defaulting to latest.
    const publishTag = computePublishTag(version, { canary, explicitTag })
    console.info(`Publishing to ${registry} with dist-tag ${publishTag}\n`)

    // safety check for major version bumps going to `latest` - require interactive
    // confirmation. a prerelease of a new major (e.g. 3.0.0-beta.0 -> `beta`) can't
    // clobber the stable line, so it skips this gate.
    const curMajor = Number.parseInt(curVersion.split('.')[0], 10)
    const nextMajor = Number.parseInt(version.split('.')[0], 10)
    if (nextMajor > curMajor && publishTag === 'latest' && !isCI) {
      console.info(`\n⚠️  MAJOR VERSION BUMP: ${curVersion} → ${version}\n`)

      for (let i = 1; i <= 3; i++) {
        const { confirmed } = await prompts({
          type: 'confirm',
          name: 'confirmed',
          message: `Confirm major version bump (${i}/3)?`,
        })
        if (!confirmed) {
          console.info('Major version bump cancelled.')
          process.exit(0)
        }
      }
    }

    if (!shouldFinish && !skipPublish && !dryRun) {
      await ensureNpmAuthentication({
        env: process.env,
        interactive: !!process.stdin.isTTY && !!process.stdout.isTTY,
        check: () => execFile('npm', ['whoami', '--registry', registry], { env: npmEnv }),
        login: () =>
          spawnify(
            `npm login --scope=@thestralui --auth-type=legacy --registry=${registry}`,
            { interactive: true }
          ),
      })
    }

    // G1 handles package builds and isolated consumer tests for the dry run.
    if (!dryRun) {
      console.info('install and build')
    }

    if (!rePublish && !shouldFinish && !dryRun && !canary) {
      await spawnify(process.env.CI ? `bun install --frozen-lockfile` : `bun install`)
    }

    // build from fresh
    if (!skipBuild && !shouldFinish && !dryRun) {
      // lets do a full clean and build:force, to ensure we dont have weird cached or leftover files
      if (buildFast) {
        const filters = canary
          ? packageJsons.map(({ name }) => `--filter='${name}'`).join(' ')
          : ''
        await spawnify(`bun run build ${filters}`)
      } else {
        await spawnify(`bun run build:force`)
      }
      await checkDistDirs()
    }

    // run checks
    if (!shouldFinish && !dryRun) {
      if (!skipChecks) {
        console.info('run checks')
        await Promise.all([spawnify(`bun run check`), spawnify(`bun run lint`)])
        await spawnify(`bun run typecheck`)
      }
      if (!skipTest) {
        console.info('run tests')
        await spawnify(`bun run test`, {
          env: {
            ...process.env,
            ...(isCI ? { CI: 'true' } : {}),
            ...(skipNativeTests ? { SKIP_NATIVE_TESTS: 'true' } : {}),
          },
        })
      }
    }

    // check clean git
    if (!dirty && !dryRun && !rePublish) {
      const out = await exec(`git status --porcelain`)
      if (out.stdout) {
        throw new Error(`Has unsaved git changes: ${out.stdout}`)
      }
    }

    // update version (never write files during a dry run - it's a read-only preview)
    if (!skipVersion && !shouldFinish && !dryRun && !canary) {
      await Promise.all(
        allPackageJsons.map(async ({ json, path }) => {
          const next = { ...json }
          next.version = version
          await writeJSON(path, next, { spaces: 2 })
        })
      )
    }

    // packages with "skipPublishIfUnchanged": true in package.json can be
    // skipped when their source hasn't changed since the last release.
    function isSkippablePackage(pkg: (typeof packageJsons)[0]) {
      return !!pkg.json.skipPublishIfUnchanged
    }

    const lastTag = await getLastReleaseRef()
    let skippedPackages: typeof packageJsons = []
    let packagesToPublish = packageJsons

    if (lastTag && !forcePublishAll) {
      const lastTagVersion = lastTag.replace(/^v/, '')
      const lastMajor = Number.parseInt(lastTagVersion.split('.')[0], 10)
      const nextMajor = Number.parseInt(version.split('.')[0], 10)
      const isMajorBump = nextMajor > lastMajor

      if (!isMajorBump) {
        const changed: typeof packageJsons = []
        const unchanged: typeof packageJsons = []

        for (const pkg of packageJsons) {
          if (!isSkippablePackage(pkg)) {
            changed.push(pkg)
            continue
          }
          const hasChanges = await hasSourceChanges(pkg.directory, lastTag)
          if (hasChanges) {
            changed.push(pkg)
          } else {
            unchanged.push(pkg)
          }
        }

        if (unchanged.length > 0) {
          console.info(
            `\nSkipping ${unchanged.length} unchanged packages:\n${unchanged.map((p) => `  - ${p.name}`).join('\n')}\n`
          )
          skippedPackages.push(...unchanged)
          packagesToPublish = changed
        }
      } else {
        console.info(`Major version bump detected, publishing all packages`)
      }
    } else if (forcePublishAll) {
      console.info(`--force-publish-all: publishing all packages`)
    }

    // for skipped packages, resolve their last published version so deps point
    // to a version that actually exists on the registry
    const skippedVersions = new Map<string, string>()

    if (skippedPackages.length > 0) {
      // resolve against the same dist-tag we're publishing to, so a beta release
      // points beta deps at the last beta, a stable at the last stable, etc.
      const distTag = publishTag
      console.info(
        `Resolving last published versions for skipped packages (tag: ${distTag})...`
      )
      const forcePublish = new Set<string>()
      await pMap(
        skippedPackages,
        async ({ name }) => {
          const lastVersion = await viewPackage(
            publishedPackageName(name),
            `dist-tags.${distTag}`
          )
          if (lastVersion) {
            skippedVersions.set(name, lastVersion)
            console.info(`  ${name}: ${lastVersion}`)
          } else {
            forcePublish.add(name)
          }
        },
        { concurrency: 10 }
      )
      if (forcePublish.size > 0) {
        console.info(
          `Publishing ${[...forcePublish].join(', ')} because no ${distTag} version could be resolved`
        )
        skippedPackages = skippedPackages.filter(({ name }) => !forcePublish.has(name))
        const skippedNames = new Set(skippedPackages.map(({ name }) => name))
        packagesToPublish = packageJsons.filter(({ name }) => !skippedNames.has(name))
      }
    }

    if (planOnly) {
      console.info(`\n── dry run: publish plan ──`)
      console.info(`version:      ${version}`)
      console.info(`npm dist-tag: ${publishTag}`)
      console.info(`\npublishing ${packagesToPublish.length} packages:\n`)
      for (const { name } of packagesToPublish) {
        console.info(
          `  ${publishedPackageName(name)}@${version} --tag ${publishTag} --access restricted --registry ${registry}`
        )
      }
      if (skippedPackages.length > 0) {
        console.info(
          `\nskipped (unchanged), dist-tag "${publishTag}" will point at last published:`
        )
        for (const { name } of skippedPackages) {
          console.info(`  ${name}@${skippedVersions.get(name) ?? '(unpublished)'}`)
        }
      }
      console.info(`\nPlan only, exiting before packing`)
      return
    }

    const stagedReleaseArtifacts = new Map<string, PackedArtifact>()
    if (dryRun || (!shouldFinish && !skipPublish)) {
      const stageBuildArgs = []
      if (!dryRun && !skipRequestedBuild) stageBuildArgs.push('--built-release')
      else if (skipBuild) stageBuildArgs.push('--skip-build')
      const g1Root = await mkdtemp(join(tmpdir(), 'thestralui-release-g1-'))
      const g1Output = join(g1Root, 'preview')
      const packageList = join(g1Root, 'publish-packages.json')
      const versionOverrides = join(g1Root, 'version-overrides.json')
      await writeJSON(
        packageList,
        packagesToPublish.map(({ name }) => name),
        { spaces: 2 }
      )
      await writeJSON(versionOverrides, Object.fromEntries(skippedVersions), {
        spaces: 2,
      })

      const stage = spawn(
        'bun',
        [
          'repo/release/v3-release-dry-run.ts',
          '--package-list',
          packageList,
          '--canary',
          'tests/packed-consumers/v3-canary',
          '--packer',
          canary ? 'bun' : 'npm',
          '--out-dir',
          g1Output,
          '--release-preview',
          '--version',
          version,
          '--version-overrides',
          versionOverrides,
          '--tag',
          publishTag,
          ...stageBuildArgs,
          ...(canary && !dryRun ? ['--pack-only'] : []),
        ],
        { stdio: 'inherit' }
      )
      const [code] = await once(stage, 'close')
      if (code !== 0) throw new Error(`Release staging failed. Inspect ${g1Output}`)

      const reportPath = join(g1Output, 'release-preview.json')
      const report = (await fs.readJSON(reportPath)) as ReleasePreviewReport
      const expectedNames = packagesToPublish.map(({ name }) => name).sort()
      const requestedNames = [...report.requestedPackages].sort()
      if (JSON.stringify(requestedNames) !== JSON.stringify(expectedNames)) {
        throw new Error(
          `G1 requested package mismatch:\nexpected ${expectedNames.join(', ')}\nreceived ${requestedNames.join(', ')}`
        )
      }

      for (const artifact of report.artifacts) {
        const expectedSource = skippedVersions.has(artifact.name)
          ? 'registry'
          : 'workspace'
        if (artifact.source !== expectedSource) {
          throw new Error(
            `G1 staged ${artifact.name} from ${artifact.source}, expected ${expectedSource}`
          )
        }
        if (!expectedNames.includes(artifact.name)) continue
        if (artifact.version !== version) {
          throw new Error(
            `G1 staged ${artifact.name}@${artifact.version}, expected ${version}`
          )
        }
        if (stagedReleaseArtifacts.has(artifact.name)) {
          throw new Error(`G1 staged duplicate artifact for ${artifact.name}`)
        }
        stagedReleaseArtifacts.set(artifact.name, artifact)
      }
      for (const name of expectedNames) {
        if (!stagedReleaseArtifacts.has(name)) {
          throw new Error(`G1 did not stage publish artifact for ${name}`)
        }
      }
      const expectedPublishCommands = expectedNames
        .map((name) => publishCommand(stagedReleaseArtifacts.get(name)!, publishTag))
        .sort()
      const reportPublishCommands = [...report.publishCommands].sort()
      if (
        JSON.stringify(reportPublishCommands) !== JSON.stringify(expectedPublishCommands)
      ) {
        throw new Error(
          `G1 publish command mismatch:\nexpected ${expectedPublishCommands.join('\n')}\nreceived ${reportPublishCommands.join('\n')}`
        )
      }
      console.info(`Packed publish bytes: ${reportPath}`)
    }
    if (dryRun) return

    if (!shouldFinish && !rePublish) {
      await spawnify(`git diff`)
    }

    if (!isCI) {
      const { confirmed } = await prompts({
        type: 'confirm',
        name: 'confirmed',
        message: 'Ready to publish?',
      })

      if (!confirmed) {
        process.exit(0)
      }
    }

    if (!shouldFinish && !skipPublish) {
      const tmpDir = await mkdtemp(join(tmpdir(), 'thestralui-publish-'))

      const isPublished = async ({ name }: { name: string }) => {
        const found = await viewPackage(
          `${publishedPackageName(name)}@${version}`,
          'version'
        )
        return found === version || (Array.isArray(found) && found.includes(version))
      }

      const confirmPublished = async (packages: { name: string }[]) => {
        const checks = await pMap(
          packages,
          async (pkg) => ({ pkg, published: await isPublished(pkg) }),
          { concurrency: 8 }
        )
        return checks.filter(({ published }) => !published).map(({ pkg }) => pkg)
      }

      console.info(
        `Checking ${packagesToPublish.length} package versions on ${registry}...`
      )
      const publishedChecks =
        canary && !rePublish
          ? packagesToPublish.map((pkg) => ({ pkg, published: false }))
          : await pMap(
              packagesToPublish,
              async (pkg) => ({ pkg, published: await isPublished(pkg) }),
              { concurrency: 8 }
            )
      const pendingPackages = publishedChecks
        .filter(({ pkg, published }) => {
          if (published) {
            console.info(`Skipping ${pkg.name}: this version is already published`)
            return false
          }
          return true
        })
        .map(({ pkg }) => pkg)

      // publish the exact G1-certified bytes: each staged tarball is re-hashed
      // immediately before publish so nothing can change between certification
      // and the registry upload.
      const publishOne = async ({ name }: { name: string }, interactive = false) => {
        const artifact = stagedReleaseArtifacts.get(name)
        if (!artifact) throw new Error(`Missing G1 artifact for ${name}`)
        const actualHash = await sha256File(artifact.tarball)
        if (actualHash !== artifact.sha256) {
          throw new Error(
            `G1 artifact changed before publish for ${name}: expected ${artifact.sha256}, received ${actualHash}`
          )
        }

        const command = publishCommand(artifact, publishTag)
        console.info(`Publishing ${name}: ${command}`)
        await spawnify(command, {
          cwd: tmpDir,
          interactive,
          env: npmEnv,
        })
      }

      if (pendingPackages.length > 0) {
        try {
          // Verify the first upload before sending the remaining batches.
          const [firstPkg, ...restPkgs] = pendingPackages
          if (isCI) {
            await retryTransientPublish({
              publish: () => publishOne(firstPkg),
              isPublished: () => isPublished(firstPkg),
              sleep,
              onRetry: (attempt, delay) =>
                console.warn(
                  `Package registry was temporarily unavailable; retrying first publish after ${delay}ms (attempt ${attempt + 1}/5)`
                ),
            })
          } else {
            await publishOne(firstPkg, true)
          }
          for (let index = 0; index < restPkgs.length; index += 6) {
            await sleep(1000)
            await Promise.all(
              restPkgs.slice(index, index + 6).map((pkg) => publishOne(pkg))
            )
          }
        } catch (error) {
          const postflight = await pMap(
            pendingPackages,
            async (pkg) => ({ pkg, published: await isPublished(pkg) }),
            { concurrency: 8 }
          )
          const completed = postflight.filter(({ published }) => published)
          const missing = postflight.filter(({ published }) => !published)

          throw new Error(
            `Publish stopped after ${completed.length} packages. Still missing:\n${missing.map(({ pkg }) => pkg.name).join('\n')}\n\nRe-run with --republish to retry only these packages.`,
            { cause: error }
          )
        }

        // npm answers roughly half of these publishes with `PUT 202 Accepted`
        // instead of 200, and its cli prints `+ name@version` and exits 0 for
        // both. a 202 usually commits within a few minutes, but not always: on
        // 3.0.0-beta.1173.1 one package of 169
        // got a 202 the registry never committed. the run went green, the beta
        // looked cut, and every consumer that bumped its pins hit
        // `No version matching "3.0.0-beta.1173.1" found`. the catch block
        // above only runs when npm itself fails, so nothing caught it.
        //
        // the window has to be generous, because the read path lags the write
        // path by minutes under a 169-package fan-out: on 3.0.0-beta.1177.1 a
        // 60-second window still had 8 packages outstanding that were all
        // present shortly after, so a short window turns a complete beta red
        // and fires pointless republishes. ten minutes separates that lag from
        // a real drop, which never resolves at all.
        const settleDeadline = Date.now() + 10 * 60_000
        let unconfirmed = await confirmPublished(pendingPackages)
        while (unconfirmed.length > 0 && Date.now() < settleDeadline) {
          console.info(
            `Waiting on ${unconfirmed.length} package(s) the registry accepted but has not committed`
          )
          await sleep(15_000)
          unconfirmed = await confirmPublished(unconfirmed)
        }
        if (unconfirmed.length > 0) {
          console.info(
            `Republishing ${unconfirmed.length} dropped package(s):\n${unconfirmed.map((pkg) => pkg.name).join('\n')}`
          )
          for (const pkg of unconfirmed) {
            // a 202 that commits between the check above and this retry answers
            // with EPUBLISHCONFLICT. the confirmation below decides, not this
            // call, so a conflict here means the version arrived after all.
            await publishOne(pkg).catch((error) =>
              console.info(`Republish of ${pkg.name} did not succeed: ${error}`)
            )
          }
          const retryDeadline = Date.now() + 5 * 60_000
          unconfirmed = await confirmPublished(unconfirmed)
          while (unconfirmed.length > 0 && Date.now() < retryDeadline) {
            await sleep(15_000)
            unconfirmed = await confirmPublished(unconfirmed)
          }
        }
        if (unconfirmed.length > 0) {
          throw new Error(
            `The registry accepted these publishes but never committed them:\n${unconfirmed.map((pkg) => pkg.name).join('\n')}\n\nRe-run with --republish to retry only these packages.`
          )
        }
      }

      console.info(`✅ Published\n`)

      // for a non-latest channel (canary/beta/rc/…), point that dist-tag at the
      // latest published version of each skipped package so e.g.
      // `npm install @thestralui/icons@beta` still resolves
      if (publishTag !== 'latest' && skippedPackages.length > 0 && !process.env.CI) {
        console.info(
          `Updating ${publishTag} dist-tags for ${skippedPackages.length} skipped packages...`
        )
        await pMap(
          skippedPackages,
          async ({ name }) => {
            try {
              const publishedName = publishedPackageName(name)
              const latestVersion = await viewPackage(publishedName, 'dist-tags.latest')
              if (latestVersion) {
                await execFile(
                  'npm',
                  [
                    'dist-tag',
                    'add',
                    `${publishedName}@${latestVersion}`,
                    publishTag,
                    '--registry',
                    registry,
                  ],
                  { env: npmEnv }
                )
                console.info(`  ✓ ${name}@${latestVersion} tagged as ${publishTag}`)
              }
            } catch (err) {
              console.warn(`  ✗ ${name}: could not update ${publishTag} tag`, err)
            }
          },
          { concurrency: 10 }
        )
      }

      // restore package.json files for undocumented releases
      if (undocumented) {
        console.info('Restoring package.json files...')
        await spawnify(`git checkout -- **/package.json`)
        console.info(`✅ Restored package.json files (undocumented release)\n`)
      }
    }

    if (!skipFinish) {
      // then git tag, commit, push
      if (!shouldFinish) {
        await spawnify(`bun install`)
      }

      const tagPrefix = canary ? 'canary' : 'v'
      const gitTag = `${tagPrefix}${version}`

      if (!shouldFinish) {
        // longer sleep since npm was missing some deps
        await sleep(10 * 1000)
      }

      await finishAndCommit()

      async function finishAndCommit(cwd = process.cwd()) {
        if (!rePublish || reRun || shouldFinish) {
          await spawnify(`git add -A`, { cwd })

          // check if there are staged changes before committing
          const hasChanges = await exec(`git diff --cached --quiet`, { cwd }).then(
            () => false,
            () => true
          )

          if (!hasChanges) {
            console.info(`No changes to commit in ${cwd}, skipping`)
            return
          }

          await spawnify(`git commit -m ${gitTag}`, { cwd })
          if (!dirty) {
            // pull once more before pushing so if there was a push in interim we get it
            const currentBranch = (
              await exec(`git rev-parse --abbrev-ref HEAD`, { cwd })
            ).stdout.trim()
            await spawnify(`git pull --rebase origin ${currentBranch}`, { cwd })
          }

          if (!canary) {
            await spawnify(`git tag ${gitTag}`, { cwd })
          }

          if (!skipPush) {
            await spawnify(`git push origin head`, { cwd })
            if (!canary) {
              await spawnify(`git push origin ${gitTag}`, { cwd })
            }
          }

          console.info(`✅ ${skipPush ? 'Versioned locally' : 'Pushed and versioned'}\n`)
        }
      }
    }

    console.info(`✅ Done\n`)
  } catch (err) {
    console.info('\nError:\n', err)
    process.exit(1)
  }
}

// --into <dir>: quick local release, packs each package and unpacks into target node_modules
const intoIdx = process.argv.indexOf('--into')
if (intoIdx !== -1) {
  const targetArg = process.argv[intoIdx + 1]
  if (!targetArg || targetArg.startsWith('--')) {
    console.error('Missing directory argument for --into')
    process.exit(1)
  }
  const targetDir = path.resolve(targetArg.replace(/^~/, process.env.HOME!))

  ;(async () => {
    const { destination } =
      await import('../../devtools/cli/src/package-migration/routes')
    const packages = discoverWorkspaces()
      .filter(({ name, lane }) => lane === 'regular' || name === '@thestralui/private-ui')
      .map(({ name, relativeDir, manifest }) => ({
        name,
        location: relativeDir,
        manifest,
      }))
    const targetPackages: Array<{
      name: string
      location: string
      destDirs: string[]
    }> = []

    const targetModulesDir = await fs.realpath(join(targetDir, 'node_modules'))
    const byName = new Map(packages.map((pkg) => [pkg.name, pkg]))
    const installedNames = new Map(packages.map(({ name }) => [name, name]))
    for (const { name, manifest } of packages) {
      if (name.startsWith('@')) continue
      if (!manifest.private && !manifest.skipPublish) {
        installedNames.set(publishedPackageName(name), name)
      }
    }
    const selected = new Set<string>()
    const queue: string[] = []
    const copies = new Map<string, string[]>()
    const visit = async (modulesDir: string): Promise<void> => {
      if (!(await fs.pathExists(modulesDir))) return
      for (const [installedName, name] of installedNames) {
        const dir = join(modulesDir, installedName)
        if (!(await fs.pathExists(join(dir, 'package.json')))) continue
        const resolvedDir = await fs.realpath(dir)
        const relativeDir = path.relative(targetModulesDir, resolvedDir)
        // retain package-manager links inside the consumer; never overwrite an external checkout.
        const destDir =
          relativeDir !== '..' &&
          !relativeDir.startsWith(`..${path.sep}`) &&
          !path.isAbsolute(relativeDir)
            ? resolvedDir
            : dir
        const found = copies.get(name) ?? []
        if (!found.includes(destDir)) found.push(destDir)
        copies.set(name, found)
      }
      for (const entry of await fs.readdir(modulesDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue
        const dir = join(modulesDir, entry.name)
        if (entry.name === '.bun' || entry.name === '.pnpm') {
          for (const stored of await fs.readdir(dir, { withFileTypes: true })) {
            if (stored.isDirectory()) await visit(join(dir, stored.name, 'node_modules'))
          }
        } else if (entry.name.startsWith('.')) {
          continue
        } else if (entry.name.startsWith('@')) {
          for (const scoped of await fs.readdir(dir, { withFileTypes: true })) {
            if (scoped.isDirectory()) await visit(join(dir, scoped.name, 'node_modules'))
          }
        } else {
          await visit(join(dir, 'node_modules'))
        }
      }
    }
    // Packing replaces the workspace packages without running an install. A new
    // runtime dependency can be absent from the previous consumer's lockfile.
    function installedDependency(from: string, name: string, root: string) {
      const paths = createRequire(join(from, 'package.json')).resolve.paths(name) ?? []
      for (const dir of paths) {
        if (dir !== root && !dir.startsWith(root + path.sep)) continue
        const candidate = join(dir, name)
        if (fs.existsSync(join(candidate, 'package.json'))) return candidate
      }
    }

    async function supplyDependencies(source: string, target: string) {
      const { dependencies } = await fs.readJSON(join(target, 'package.json'))
      for (const name of Object.keys(dependencies ?? {})) {
        if (
          installedNames.has(name) ||
          installedDependency(target, name, targetModulesDir)
        )
          continue
        // Keep the app's existing resolutions, including all peer dependencies.
        // Missing packages stay local to the package that actually needs them.
        const origin = installedDependency(source, name, process.cwd())
        if (!origin) throw new Error(`Missing runtime dependency ${name} in ${source}`)
        const modules = join(target, 'node_modules')
        const dest = join(modules, name)
        for (const dir of new Set([modules, path.dirname(dest), dest])) {
          if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) {
            throw new Error(`Cannot install ${name} through symlink ${dir}`)
          }
        }
        const resolved = await fs.realpath(origin)
        await fs.copy(resolved, dest, {
          overwrite: false,
          errorOnExist: true,
          filter: (file) => path.basename(file) !== 'node_modules',
        })
        await supplyDependencies(resolved, dest)
      }
    }

    await visit(join(targetDir, 'node_modules'))
    // After a migration the manifest can already name the new family while
    // node_modules still contains the previous individual components.
    const consumerFile = join(targetDir, 'package.json')
    const consumer = (await fs.pathExists(consumerFile))
      ? await fs.readJSON(consumerFile)
      : {}
    const declared = new Set(
      Object.keys({
        ...consumer.dependencies,
        ...consumer.devDependencies,
        ...consumer.optionalDependencies,
      })
    )
    for (const installed of [...copies.keys(), ...declared]) {
      const name = installedNames.get(installed)
      if (!name || selected.has(name)) continue
      selected.add(name)
      queue.push(name)
    }

    while (queue.length > 0) {
      const pkg = byName.get(queue.pop()!)!
      const manifest = await fs.readJSON(join(pkg.location, 'package.json'))
      for (const name of Object.keys({
        ...manifest.dependencies,
        ...manifest.optionalDependencies,
      })) {
        if (!byName.has(name) || selected.has(name)) continue
        selected.add(name)
        queue.push(name)
      }
    }
    for (const name of selected) {
      const pkg = byName.get(name)!
      targetPackages.push({
        ...pkg,
        destDirs: copies.get(name) ?? [join(targetDir, 'node_modules', name)],
      })
    }
    if (targetPackages.length === 0) {
      throw new Error('No upstream packages are installed in the target')
    }

    console.info(
      `Installing ${targetPackages.length} local packages:\n${targetPackages
        .map((pkg) => `  ${pkg.name}`)
        .join('\n')}`
    )

    const tmpDir = await fs.mkdtemp(join(tmpdir(), 'thestralui-release-into-'))

    try {
      if (!skipBuild) {
        await execFile(
          'bun',
          [
            'x',
            'turbo',
            'run',
            'build',
            ...targetPackages.map(({ name }) => `--filter=${name}`),
          ],
          { maxBuffer: 50 * 1024 * 1024 }
        )
      }

      let released = 0
      const failures: string[] = []

      await pMap(
        targetPackages,
        async ({ name, location, destDirs }, index) => {
          const cwd = path.resolve(location)

          try {
            const packageTmpDir = join(tmpDir, `package-${index}`)
            await ensureDir(packageTmpDir)
            await execFile(
              'bun',
              ['pm', 'pack', '--ignore-scripts', '--destination', packageTmpDir],
              { cwd }
            )
            const packedFiles = await fs.readdir(packageTmpDir)

            if (packedFiles.length !== 1 || !packedFiles[0].endsWith('.tgz')) {
              throw new Error(`npm pack produced ${packedFiles.length} files`)
            }

            const actualTgz = join(packageTmpDir, packedFiles[0])
            const stagedDir = join(tmpDir, `staged-${index}`)
            await ensureDir(stagedDir)

            await execFile('tar', [
              '-xzf',
              actualTgz,
              '-C',
              stagedDir,
              '--strip-components=1',
            ])

            const manifestPath = join(stagedDir, 'package.json')
            const manifest = await fs.readJSON(manifestPath)
            for (const field of [
              'dependencies',
              'optionalDependencies',
              'peerDependencies',
            ]) {
              for (const name of Object.keys(manifest[field] ?? {})) {
                if (!manifest[field][name].startsWith('workspace:')) continue
                const dependency = byName.get(name)
                if (!dependency) throw new Error(`Unknown workspace dependency ${name}`)
                const dependencyManifest = await fs.readJSON(
                  join(dependency.location, 'package.json')
                )
                manifest[field][name] = dependencyManifest.version
              }
            }
            await writeJSON(manifestPath, manifest, { spaces: 2 })
            for (const [copyIndex, destDir] of destDirs.entries()) {
              const copyDir = join(tmpDir, `copy-${index}-${copyIndex}`)
              await fs.copy(stagedDir, copyDir)
              if (
                !name.startsWith('@') &&
                (await fs.pathExists(join(destDir, 'package.json')))
              ) {
                const installed = await fs.readJSON(join(destDir, 'package.json'))
                if (
                  installed.name !== name &&
                  installedNames.get(installed.name) === name
                ) {
                  await writeJSON(
                    join(copyDir, 'package.json'),
                    { ...manifest, name: installed.name },
                    { spaces: 2 }
                  )
                }
              }
              // preserve unrelated nested dependencies; external symlinks are replaced
              if (
                (await fs.pathExists(destDir)) &&
                !(await fs.lstat(destDir)).isSymbolicLink()
              ) {
                const nestedModules = join(destDir, 'node_modules')
                if (await fs.pathExists(nestedModules)) {
                  await fs.move(nestedModules, join(copyDir, 'node_modules'))
                }
              }
              await fs.remove(destDir)
              await fs.move(copyDir, destDir)
              await supplyDependencies(cwd, await fs.realpath(destDir))
            }
            released++
            console.info(`  ✓ ${name}`)
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err)
            failures.push(`${name}: ${message}`)
            console.warn(`  ✗ ${name}: ${message}`)
          }
        },
        { concurrency: 1 }
      )

      if (failures.length > 0 || released !== targetPackages.length) {
        throw new Error(
          `Local install failed for ${failures.length} of ${targetPackages.length} packages:\n${failures.join('\n')}`
        )
      }

      // A stale native provider can still be autolinked. Only remove known
      // retired siblings in the consumer, after every replacement succeeded.
      const scope = join(targetModulesDir, '@thestralui')
      if ((await fs.pathExists(scope)) && !(await fs.lstat(scope)).isSymbolicLink()) {
        for (const folder of await fs.readdir(scope, { withFileTypes: true })) {
          const name = '@thestralui/' + folder.name
          if (byName.has(name) || declared.has(name) || destination(name, true) === name)
            continue
          const dir = join(scope, folder.name)
          const file = join(dir, 'package.json')
          if ((await fs.pathExists(file)) && (await fs.readJSON(file)).name === name) {
            await fs.remove(dir)
          }
        }
      }

      console.info(`\n✅ Released ${released} packages into ${targetDir}`)
    } finally {
      await fs.remove(tmpDir)
    }
  })()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err)
      process.exit(1)
    })
} else {
  run()
}
