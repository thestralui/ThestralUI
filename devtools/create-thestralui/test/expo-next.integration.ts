/// <reference types="bun" />
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { starterArchiveOverrides } from './starter-archives'
import { createStarterSource, readManifest } from './starter-fixture'

// The negative cases need the real exit status and the diagnostic from the same process.
function captureBun(args: string[], cwd: string, env: NodeJS.ProcessEnv, input?: string) {
  return new Promise<{ status: number; stdout: string; stderr: string }>(
    (resolve, reject) => {
      const child = execFile(
        'bun',
        args,
        { cwd, env, encoding: 'utf8' },
        (error, stdout, stderr) => {
          const status = error ? error.code : 0
          if (typeof status !== 'number' || error?.signal) {
            reject(error)
            return
          }
          resolve({ status, stdout, stderr })
        }
      )
      child.stdin?.end(input)
    }
  )
}

const temp = mkdtempSync(join(tmpdir(), 'expo-next-scaffold-'))
try {
  const { source } = createStarterSource(temp)
  const project = join(temp, 'client-app')
  execFileSync(
    'node',
    [join(__dirname, '../run.js'), project, '--template', 'expo-next', '--skip-install'],
    {
      env: {
        ...process.env,
        THESTRALUI_STARTER_SOURCE: source,
        THESTRALUI_STARTER_REF: 'main',
        GIT_ALLOW_PROTOCOL: 'file',
      },
      stdio: 'inherit',
    }
  )

  // Install the release-shaped packages from this checkout, including unpublished changes.
  const manifestFile = join(project, 'package.json')
  const manifest = readManifest(manifestFile)
  const archives = process.env.THESTRALUI_STARTER_ARCHIVES
  Object.assign(
    manifest.overrides,
    await starterArchiveOverrides(
      archives || join(temp, 'archives'),
      archives ? 'verify' : 'pack'
    )
  )
  writeFileSync(manifestFile, JSON.stringify(manifest))
  // Bun overrides skip npm: aliases, so point the scoped umbrella alias at its archive.
  const designFile = join(project, 'packages/design/package.json')
  const design = readManifest(designFile)
  assert.match(design.dependencies.thestralui, /^npm:@thestralui\/thestralui@/)
  design.dependencies.thestralui = manifest.overrides.thestralui
  writeFileSync(designFile, JSON.stringify(design))
  assert.match(readFileSync(join(project, '.npmrc'), 'utf8'), /\$\{NODE_AUTH_TOKEN\}/)
  const options = {
    cwd: project,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      CI: '1',
      EXPO_NO_TELEMETRY: '1',
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: 'inherit' as const,
  }
  // Development tooling is required for the release checks.
  execFileSync('bun', ['install'], {
    ...options,
    env: { ...options.env, NODE_ENV: 'development' },
  })
  const run = (...args: string[]) => execFileSync('bun', ['run', ...args], options)
  run('typecheck')
  run('lint')
  for (const file of [
    'apps/next/app/page.tsx',
    'apps/expo/App.tsx',
    'packages/design/FieldNotes.tsx',
  ]) {
    const guard = await captureBun(
      ['x', '--no-install', 'eslint', '--stdin', '--stdin-filename', file],
      project,
      options.env,
      'export const Example = () => <div />'
    )
    assert.equal(guard.status, 1)
    assert.match(guard.stdout, /thestralui\/no-host-elements/)
  }
  run('test')

  const css = join(project, 'packages/design/thestralui.generated.css')
  assert.match(readFileSync(css, 'utf8'), /--c-space-gutter/)
  rmSync(css)
  for (const [dir, script] of [
    ['apps/next', 'build'],
    ['apps/expo', 'build:web'],
  ]) {
    const rejected = await captureBun(['run', '--cwd', dir, script], project, options.env)
    assert.equal(rejected.status, 1)
    assert.match(
      rejected.stdout + rejected.stderr,
      /Generated design CSS is missing or stale/
    )
  }
  run('generate:css')
  run('build')
  assert.ok(readFileSync(join(project, 'apps/next/.next/BUILD_ID'), 'utf8').trim())
  const expo = join(project, 'apps/expo/dist')
  const web = join(expo, 'web')
  assert.match(readFileSync(join(web, 'index.html'), 'utf8'), /\.css/)
  const styleSheets = readdirSync(web, { recursive: true, encoding: 'utf8' }).filter(
    (file) => file.endsWith('.css')
  )
  assert.ok(
    styleSheets.some((file) =>
      readFileSync(join(web, file), 'utf8').includes('--c-space-gutter')
    )
  )
  assert.ok(
    readdirSync(join(expo, 'ios/_expo/static/js/ios')).some((file) =>
      /\.(?:js|hbc)$/.test(file)
    )
  )
  run('test:next')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
