import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

export type Runner = 'vitest' | 'playwright' | 'detox' | 'bun' | 'instrumentation'

export interface Suite {
  runner: Runner
  cwd: string
  args: string[]
  env: Record<string, string>
  project: string
  files: string[]
  playwrightConfig?: boolean
}

export function rosterSuites(root = process.cwd()): Suite[] {
  const paths = execFileSync(
    'rg',
    [
      '--files',
      '--hidden',
      '--no-ignore-parent',
      '--no-ignore-global',
      '--no-require-git',
      '--glob',
      '!.git',
      '--glob',
      '!node_modules',
    ],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 24 * 1024 * 1024,
    }
  )
    .trim()
    .split('\n')
    .sort()
  const playwrightPackages = new Set(
    paths
      .filter((file) => /(?:^|\/)playwright\.config\.[mc]?[jt]s$/.test(file))
      .map((file) => dirname(resolve(root, file)))
  )
  const groups = new Map<string, Suite>()
  function addSuite(runner: Runner, project: string, files: string[]) {
    if (files.length)
      groups.set(runner, { runner, project, files, cwd: root, args: [], env: {} })
  }
  addSuite(
    'instrumentation',
    'android',
    paths.filter(
      (file) => file.includes('/src/androidTest/java/') && file.endsWith('Test.java')
    )
  )
  const bunFiles: string[] = []
  for (const file of paths) {
    if (!/\.(?:test(?:-d)?|spec)\.[mc]?[jt]sx?$/.test(file)) continue
    const content = readFileSync(join(root, file), 'utf8')
    if (/['"](?:bun:test|node:test)['"]/.test(content)) {
      if (
        (file.startsWith('apps/docs-site/') ||
          file.startsWith('repo/ci/probes/test-') ||
          file === 'repo/ci/probes/api-public-contracts-families.test.ts') &&
        /['"]bun:test['"]/.test(content)
      )
        bunFiles.push(file)
      continue
    }
    let cwd = dirname(resolve(root, file))
    while (cwd !== root && !existsSync(join(cwd, 'package.json'))) cwd = dirname(cwd)
    if (file.startsWith('tests/e2e/native/')) cwd = join(root, 'apps/harness')
    const pkg = relative(root, cwd)
    let path = relative(cwd, join(root, file))
    const runner: Runner | undefined = file.startsWith('tests/e2e/native/')
      ? 'detox'
      : /['"](?:@playwright\/test|playwright\/test)['"]/.test(content)
        ? 'playwright'
        : /['"]vitest(?:-native)?['"]/.test(content) ||
            (file.includes('.test-d.') && !content.trim()) ||
            (!file.includes('.test-d.') &&
              (pkg === 'code/compiler/static-tests' ||
                (existsSync(join(cwd, 'vitest.config.ts')) &&
                  /\b(?:describe|it|test)\s*\(/.test(content))))
          ? 'vitest'
          : undefined
    if (!runner) continue
    if (runner === 'playwright') {
      let dir = dirname(resolve(root, file))
      while (dir !== cwd && !playwrightPackages.has(dir)) dir = dirname(dir)
      cwd = dir
      path = relative(cwd, join(root, file))
    }
    const env: Record<string, string> = {}
    const options: string[] = []
    if (runner === 'vitest') {
      const platform = path.match(/\.(native|ios|tvos|androidtv|android)\.test\./)?.[1]
      if (
        [
          'code/core/core-test',
          'code/ui/components-test',
          'code/ui/native-nav-theme',
          'code/compiler/static-tests',
          'code/core/monorepo-test',
          'code/ui/text-test',
        ].includes(pkg)
      ) {
        options.push(
          '--config',
          '../../packages/vite-plugin-internal/src/' +
            (pkg === 'code/compiler/static-tests'
              ? 'vite.config.cjs.ts'
              : 'vite.config.ts')
        )
        env.THESTRALUI_TARGET = platform ? 'native' : 'web'
        if (platform && platform !== 'native') env.TEST_NATIVE_PLATFORM = platform
        if (pkg === 'code/ui/components-test' && !platform) env.TEST_ENVIRONMENT = 'jsdom'
        if (pkg === 'code/compiler/static-tests') env.INCLUDE_CSS_COLOR_NAMES = '1'
        if (file.endsWith('/tests/bailoutMetric.web.test.tsx')) {
          Object.assign(env, {
            BAILOUT_METRIC: '1',
            DISABLE_NATIVE_TEST: '1',
            NODE_ENV: 'production',
            TEST_ENVIRONMENT: './tests/lib/happyDomSsrEnvironment.ts',
          })
        }
        if (file.endsWith('/getCSSBench.web.test.tsx')) env.GETCSS_BENCH = '1'
        if (file.endsWith('/renderLoopBench.web.test.tsx')) env.RENDER_BENCH = '1'
      } else if (
        pkg === 'tests/consumers/next-turbopack' &&
        path === 'tests/turbopack.test.ts'
      ) {
        options.push('--config', 'vitest.roster.config.ts')
      } else if (pkg === 'code/core/tailwind' && platform) {
        options.push('--config', 'vitest.native.config.ts')
      } else if (pkg === 'code/compiler/vite-plugin') {
        options.push('--config', 'vite.test.config.ts')
      } else if (
        pkg === 'tests/packed-consumers/v3-canary' ||
        pkg === 'tests/registry/blank-expo'
      ) {
        env.THESTRALUI_TARGET = 'native'
      }
      if (file.includes('.test-d.')) {
        options.push('--typecheck')
        if (pkg === 'code/core/dom')
          options.push('--typecheck.tsconfig', 'tsconfig.test.json')
      }
    }
    if (runner === 'playwright' && pkg === 'code/sandbox') env.TEST_MODE = 'both'
    for (const project of runner === 'detox'
      ? ['ios', 'android']
      : [runner === 'vitest' ? 'unit' : '']) {
      // The iOS shard manifest explicitly reserves this spec for the Android lane.
      if (project === 'ios' && file === 'tests/e2e/native/SelectAndroidOnPress.test.ts')
        continue
      const key = JSON.stringify([runner, cwd, options, env, project])
      const suite = groups.get(key) ?? {
        runner,
        cwd,
        env,
        args: [...options],
        project,
        files: [],
        playwrightConfig: runner === 'playwright' && playwrightPackages.has(cwd),
      }
      groups.set(key, suite)
      suite.files.push(file)
      suite.args.push(path)
      if (file === 'code/core/core-test/getSplitStyles.tokenProvenance.native.test.tsx') {
        groups.set(file, {
          runner,
          cwd,
          project,
          files: [file],
          args: [...options, path],
          env: {
            ...env,
            NODE_ENV: 'development',
            THESTRALUI_ENABLE_STYLE_TOKEN_PROVENANCE: '1',
          },
        })
      }
    }
  }
  addSuite('bun', 'unit', bunFiles)
  const suites = [...groups.values()]
  for (const cwd of playwrightPackages) {
    // A new project may register every test through shared fixtures or custom testMatch.
    if (
      !suites.some(
        (suite) =>
          suite.cwd === cwd && suite.playwrightConfig && !suite.args.includes('--config')
      )
    ) {
      suites.push({
        runner: 'playwright',
        cwd,
        env: {},
        args: [],
        project: '',
        files: [],
        playwrightConfig: true,
      })
    }
  }
  return suites
}
