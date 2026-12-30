import { spawnSync } from 'node:child_process'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings)
  return []
}

const extensions = '{js,jsx,cjs,mjs,ts,tsx,cts,mts}'

function sourceConfig(platform: string) {
  const inactive = ['web', 'ios', 'android', 'native'].filter(
    (suffix) => suffix !== platform && !(suffix === 'native' && platform !== 'web')
  )
  const suffix = new RegExp('\\.(' + inactive.join('|') + ')\\.[^.]+$')
  const workspaces: Record<
    string,
    { entry: string[]; project: string[]; vitest?: false }
  > = {}
  for (const file of globSync(
    '{packages/**,tests/{components,core,monorepo,text,packages/*},devtools/{cli,compiler,create-thestralui,editor/language-service,editor/vscode,eslint-plugin}}/package.json'
  )) {
    const pkg = JSON.parse(readFileSync(file, 'utf8'))
    const dir = dirname(file)
    const entry = new Set<string>(strings(pkg.source))
    // Include package-owned JS and TS programs explicitly invoked by package scripts.
    for (const command of strings(pkg.scripts)) {
      for (const match of command.matchAll(
        /(?:^|&&\s+|;\s*)(?:bun|node|tsx)\s+(?:run\s+)?(?:\.\/)?((?:scripts|bench)\/[\w./-]+\.[cm]?[jt]sx?)(?=\s|$)/g
      )) {
        if (existsSync(join(dir, match[1]))) entry.add(match[1])
      }
    }
    if (pkg.devDependencies?.vitest) {
      for (const file of globSync('vitest.config.' + extensions, { cwd: dir }))
        entry.add(file)
      for (const command of strings(pkg.scripts)) {
        for (const match of command.matchAll(
          /(?:^|\s)--config(?:=|\s+)(?:\.\/)?([\w./-]+\.[cm]?[jt]s)(?=\s|$)/g
        )) {
          if (!match[1].startsWith('../') && existsSync(join(dir, match[1])))
            entry.add(match[1])
        }
      }
    }
    // TypeScript resolves public JS exports to an adjacent
    // declaration. Unrelated declarations must still be checked by Knip.
    for (const branch of Object.values(pkg.exports ?? {})) {
      const targets =
        branch && typeof branch === 'object' && 'types' in branch ? branch.types : branch
      for (const target of strings(targets)) {
        if (!/^\.\/[^*]+\.[cm]?js$/.test(target) || !existsSync(join(dir, target)))
          continue
        const types = target.replace(/\.([cm]?)js$/, '.d.$1ts')
        if (existsSync(join(dir, types))) entry.add(types)
      }
    }
    // ThestralUI publishes parallel dist and declaration trees with the same source stems.
    for (const target of strings([
      pkg.exports,
      pkg.main,
      pkg.module,
      pkg.types,
      pkg.bin,
    ])) {
      const stem = target.match(
        /^(?:\.\/)?(?:dist\/(?:esm\/|cjs\/)?|types\/)(.+?)(?:\.d)?\.(?:[cm]?[jt]sx?)$/
      )?.[1]
      if (stem) {
        for (const source of globSync('src/' + stem + '.' + extensions, { cwd: dir }))
          entry.add(source)
        if (
          platform === 'web' &&
          !/\.(web|native|ios|android)$/.test(stem) &&
          /^(?:\.\/)?dist\//.test(target)
        ) {
          for (const source of globSync('src/' + stem + '.web.' + extensions, {
            cwd: dir,
          }))
            entry.add(source)
        }
      } else if (/\.(?:[cm]?[jt]sx?)$/.test(target)) {
        entry.add(target)
      } else if (target.startsWith('./') && extname(target)) {
        const declaration =
          target.slice(0, -extname(target).length) + '.d' + extname(target) + '.ts'
        if (existsSync(join(dir, declaration))) entry.add(declaration)
      }
    }
    workspaces[dir] = {
      entry: [
        ...[...entry].filter((source) => !suffix.test(source)),
        '**/*.{test,spec,test-d}.' + extensions,
        ...inactive.map((name) => '!**/*.' + name + '.{test,spec,test-d}.' + extensions),
      ].map((source) => source + '!'),
      project: ['src/**/*.' + extensions + '!', '*.' + extensions + '!'],
      // The repository deliberately counts its test consumers. Keep the explicit test
      // entries above when Knip would otherwise subtract Vitest's dev-only patterns.
      ...(pkg.devDependencies?.vitest && { vitest: false as const }),
    }
  }
  return { workspaces }
}

function scanWorkspace(config: string): Violation[] {
  const executable = join(import.meta.dir, '../../node_modules/.bin/knip')
  const scan = spawnSync(
    executable,
    [
      '--config',
      config,
      '--workspace',
      './{packages/**,tests/{components,core,monorepo,text,packages/*},devtools/{cli,compiler,create-thestralui,editor/language-service,editor/vscode,eslint-plugin}}',
      '--strict',
      '--include',
      'files,exports',
      '--reporter',
      'json',
      '--no-config-hints',
    ],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  )
  if (scan.error) throw scan.error
  if (scan.status !== 0 && scan.status !== 1) throw Error(scan.stderr || 'Knip failed')
  if (!scan.stdout.trim()) throw Error(scan.stderr || 'Knip returned no report')
  const violations: Violation[] = []
  for (const { file, files, exports } of JSON.parse(scan.stdout).issues) {
    if (files.length) violations.push({ path: file, rule: 'unused-file', snippet: file })
    for (const { name, line } of exports) {
      violations.push({ path: file, rule: 'unused-export', snippet: name, line })
    }
  }
  if (scan.status === 1 && !violations.length)
    throw Error(scan.stderr || 'Knip failed without findings')
  return violations
}

export default {
  name: 'unused-library',
  description: 'Check core and UI workspace source for unused files and exports.',
  async run() {
    const temp = await mkdtemp(join(tmpdir(), 'thestralui-knip-'))
    try {
      const helper = pathToFileURL(
        join(import.meta.dir, 'unused-platform-config.mjs')
      ).href
      const scans = []
      for (const platform of ['web', 'ios', 'android']) {
        const config = join(temp, platform + '.mjs')
        await writeFile(
          config,
          'import { platformCompilers } from ' +
            JSON.stringify(helper) +
            '\n' +
            'export default { ...' +
            JSON.stringify(sourceConfig(platform)) +
            ', compilers: platformCompilers(' +
            JSON.stringify(platform) +
            ') }'
        )
        scans.push(scanWorkspace(config))
      }
      // A platform that cannot reach a file cannot consume its exports either.
      // Keep an orphan file, or an unused export in every graph that reaches its file.
      const key = (v: Violation) => JSON.stringify([v.path, v.rule, v.snippet])
      const graphs = scans.map((scan) => new Set(scan.map(key)))
      const orphans = scans.map(
        (scan) => new Set(scan.filter((v) => v.rule === 'unused-file').map((v) => v.path))
      )
      const issues = new Map(scans.flat().map((v) => [key(v), v]))
      const violations = [...issues.values()].filter((v) =>
        graphs.every(
          (graph, i) =>
            graph.has(key(v)) || (v.rule === 'unused-export' && orphans[i].has(v.path))
        )
      )
      return { violations, notes: ['Resolved library source on web, iOS and Android.'] }
    } finally {
      await rm(temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
