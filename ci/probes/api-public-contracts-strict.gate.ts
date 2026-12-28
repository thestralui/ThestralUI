import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const testConfig = resolve(import.meta.dir, '../../tsconfig.test.json')
const { compilerOptions, include } = JSON.parse(readFileSync(testConfig, 'utf8')) as {
  compilerOptions: Record<string, boolean>
  include: string[]
}
const testGlobs = include.map((pattern) => new Bun.Glob(pattern))
const tsc = join(dirname(require.resolve('typescript/package.json')), 'bin/tsc')

function nearest(file: string, names: string[]) {
  let dir = dirname(file)
  while (true) {
    for (const name of names) {
      const path = join(dir, name)
      if (existsSync(path)) return path
    }
    if (dir === '.') return
    dir = dirname(dir)
  }
}

async function writeConfig(file: string, value: unknown) {
  const contents = JSON.stringify(value)
  if (!existsSync(file) || readFileSync(file, 'utf8') !== contents)
    await writeFile(file, contents)
}

export default {
  name: 'api-public-contracts-strict',
  description: 'Ratchet strict source and test diagnostics per owning package.',
  async run() {
    const scope = existsSync('.git')
      ? ['--untracked']
      : ['--no-index', '--exclude-standard']
    // Listing files without a matching line includes empty files. The contradictory
    // expression lists every candidate while Git applies the checkout's ignore rules.
    const scan = spawnSync(
      'git',
      [
        'grep',
        ...scope,
        '-L',
        '-z',
        '-e',
        '^',
        '--and',
        '--not',
        '-e',
        '^',
        '--',
        '*.ts',
        '*.tsx',
        '*.mts',
        '*.cts',
      ],
      { encoding: 'utf8' }
    )
    if (scan.error) throw scan.error
    if (scan.status !== 0)
      throw Error(scan.stderr || 'No TypeScript input files discovered')
    const files = scan.stdout.split('\0').filter(Boolean).sort()
    const projects = new Map<string, { config: string; files: string[] }>()
    let tests = 0
    for (const file of files) {
      if (/\.(?:d\.ts|d\.cts|d\.mts)$/.test(file) && /(?:^|\/)types\//.test(file))
        continue
      const test = testGlobs.some((glob) => glob.match(file))
      const config = nearest(
        file,
        test ? ['tsconfig.test.json', 'tsconfig.json'] : ['tsconfig.json']
      )
      if (!config) throw Error(`${file}: missing tsconfig.json`)
      const pkg = nearest(file, ['package.json'])
      if (!pkg) throw Error(`${file}: missing owning package.json`)
      // Keep package augmentations and test globals isolated from other consumers.
      const key = [pkg, config, test].join(':')
      const project = projects.get(key) ?? { config, files: [] }
      project.files.push(resolve(file))
      projects.set(key, project)
      if (test) tests++
    }

    const root = process.cwd()
    // TypeScript owns invalidation. Keep incremental outputs outside the checkout.
    const cache = join(
      tmpdir(),
      'thestralui-api-public-contracts-typecheck-' +
        createHash('sha256').update(root).digest('hex').slice(0, 16)
    )
    await mkdir(cache, { recursive: true })
    const lock = join(cache, 'running')
    let temp = cache
    try {
      await mkdir(lock)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      temp = await mkdtemp(join(tmpdir(), 'thestralui-strict-'))
    }
    try {
      if (existsSync('node_modules') && !existsSync(join(temp, 'node_modules')))
        await symlink(resolve('node_modules'), join(temp, 'node_modules'))
      // Production packages share the root compiler settings. Check ordinary modules
      // together, keeping ambient declarations, consumer configurations and tests isolated.
      const batches = new Map<string, { config: string; files: string[] }>()
      for (const [id, project] of projects) {
        let key = id
        if (
          /^(?:code\/(?:core|ui|packages)\/[^/]+|devtools\/.+|tests\/compiler\/[^/]+)\/tsconfig\.json$/.test(
            project.config
          )
        ) {
          const settings = Bun.JSONC.parse(readFileSync(project.config, 'utf8')) as {
            extends?: string
            compilerOptions?: Record<string, unknown>
          }
          const options = settings.compilerOptions ?? {}
          if (
            typeof settings.extends === 'string' &&
            resolve(dirname(project.config), settings.extends) ===
              resolve('tsconfig.json') &&
            Object.keys(options).every((k) =>
              ['composite', 'isolatedDeclarations'].includes(k)
            ) &&
            !project.files.some((f) =>
              /declare\s+(global|module\s+['"])/.test(readFileSync(f, 'utf8'))
            )
          ) {
            key = [options.isolatedDeclarations === true, id.endsWith(':true')].join(':')
          }
        }
        const batch = batches.get(key) ?? { config: project.config, files: [] }
        batch.files.push(...project.files)
        batches.set(key, batch)
      }
      const references: { path: string }[] = []
      const configs = new Map<string, string>()
      const bunTypes = join(temp, 'bun-test.d.ts')
      if (!existsSync(bunTypes))
        await writeFile(bunTypes, '/// <reference types="bun" />\n')
      for (const [key, { config, files }] of batches) {
        const bunTest = files.some((file) =>
          /['"]bun:test['"]/.test(readFileSync(file, 'utf8'))
        )
        const id = createHash('sha256').update(key).digest('hex').slice(0, 16)
        const path = join(temp, `project-${id}.json`)
        await writeConfig(path, {
          extends: resolve(config),
          compilerOptions: {
            ...compilerOptions,
            composite: false,
            incremental: true,
            rootDir: root,
            tsBuildInfoFile: join(temp, `${id}.tsbuildinfo`),
          },
          files: bunTest ? [...files, bunTypes] : files,
          include: [],
          references: [],
        })
        configs.set(basename(path), config)
        references.push({ path })
      }
      const solution = join(temp, 'tsconfig.json')
      await writeConfig(solution, { files: [], references })
      const seen = new Set<string>()
      const violations: Violation[] = []
      const sourceLines = new Map<string, string[]>()
      const packages = new Map<string, number>()
      function check(solution: string) {
        const result = spawnSync(
          'node',
          [tsc, '-b', solution, '--pretty', 'false', '--builders', '1', '--verbose'],
          {
            encoding: 'utf8',
            env: { ...process.env, GOMAXPROCS: '2' },
            maxBuffer: 64 * 1024 * 1024,
          }
        )
        if (result.error) throw result.error
        if (result.signal || result.stderr.trim())
          throw Error(result.stderr || `tsc terminated by ${result.signal}`)
        const invalid = new Set<string>()
        let activeProject = ''
        let activeConfig = ''
        for (const line of result.stdout.split(/\r?\n/)) {
          if (/^(?:\[.*?\]|\d{1,2}:\d{2}:\d{2}(?: [AP]M)? - )/.test(line)) {
            const building = /Building project '(.+?)'/.exec(line)
            if (building) {
              activeProject = basename(building[1])
              activeConfig = configs.get(activeProject) ?? ''
            }
            continue
          }
          if (line.startsWith('    * ') || line.startsWith('* ')) continue
          const global = /^error (TS\d+): (.+)$/.exec(line)
          if (global && activeConfig) {
            invalid.add(activeProject)
            violations.push({
              path: activeConfig,
              rule: global[1],
              snippet: global[2],
              message: global[2],
            })
            continue
          }
          if (!line || /^\s/.test(line)) continue
          const parsed = /^(.+)\((\d+),(\d+)\): error (TS\d+): (.+)$/.exec(line)
          if (!parsed) throw Error(line)
          const [, filename, row, column, rule, diagnostic] = parsed
          const originatingConfig = configs.get(basename(filename))
          if (originatingConfig) invalid.add(basename(filename))
          const path =
            originatingConfig ?? relative(root, resolve(filename)).split('\\').join('/')
          // A workspace's own source is checked at its real path. Installed dependencies
          // can ship TS implementations, whose internal diagnostics belong upstream.
          if (path.split('/').includes('node_modules')) continue
          if (path.startsWith('../') || !existsSync(path)) throw Error(line)
          const message = diagnostic.replaceAll(root + '/', '').replaceAll(temp + '/', '')
          const key = [path, row, column, rule, message].join(':')
          if (seen.has(key)) continue
          seen.add(key)
          const lines = sourceLines.get(path) ?? readFileSync(path, 'utf8').split(/\r?\n/)
          sourceLines.set(path, lines)
          const source = lines[Number(row) - 1] ?? ''
          violations.push({
            path,
            line: Number(row),
            rule,
            snippet: originatingConfig
              ? message
              : `${source.trim()} | ${source.slice(Number(column) - 1).trim() || rule}`,
            message,
          })
        }
        if (result.status !== 0 && !result.stdout.includes('error TS'))
          throw Error(`tsc exited ${result.status} without diagnostics`)
        return invalid
      }

      const invalid = check(solution)
      // TS stops before semantic checking when a package's compiler options are
      // obsolete. Keep those findings and also compile its inputs with the root options.
      if (invalid.size) {
        const compatibility: { path: string }[] = []
        for (const file of invalid) {
          const base = JSON.parse(readFileSync(join(temp, file), 'utf8'))
          const path = join(temp, 'strict-' + file)
          base.extends = resolve('tsconfig.json')
          base.compilerOptions.tsBuildInfoFile = path + '.tsbuildinfo'
          await writeConfig(path, base)
          configs.set(basename(path), configs.get(file)!)
          compatibility.push({ path })
        }
        const secondary = join(temp, 'legacy-options.json')
        await writeConfig(secondary, { files: [], references: compatibility })
        if (check(secondary).size)
          throw Error('Root strict settings failed to check legacy project inputs')
      }
      for (const violation of violations) {
        const pkg = dirname(nearest(violation.path, ['package.json'])!)
        packages.set(pkg, (packages.get(pkg) ?? 0) + 1)
      }
      return {
        violations,
        notes: [
          `${projects.size} package source/test groups in ${batches.size} compiler projects (${invalid.size} also checked with root settings), ${files.length} files discovered, ${tests} test inputs`,
          ...Array.from(packages)
            .sort()
            .map(([pkg, count]) => `${pkg}: ${count}`),
        ],
      }
    } finally {
      await rm(temp === cache ? lock : temp, { recursive: true, force: true })
    }
  },
} satisfies Gate
