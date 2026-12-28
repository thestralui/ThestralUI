import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { validateBaseline, type Violation } from '../../scripts/lib/exceptions'
import { dataFacts, sourceFacts, removed } from './weakening-policy'
import type { Gate } from './run'

const source = /\.[cm]?[jt]sx?$/
const protectedPath =
  /^code\/(?:comparisons\/|test-app(?:-go)?\/flows\/)|\/\.maestro\/|^(?:scripts|ci|gates|\.github|\.githooks|\.husky)\/|(?:^|\/)(?:__tests__|tests?|e2e|rules|baselines?|screenshots|__snapshots__)\/|\.(?:spec|test(?:-d)?)\.|(?:baseline|budget|ceiling|threshold|roster|\.detoxrc|(?:playwright|jest|vitest).*config|release-evidence)|(?:^|\/)(?:\.node-version|\.ox(?:lint|fmt)rc\.jsonc?|tsconfig\.json|package\.json|bun\.lock)$/i
const suppression =
  /(?:eslint|oxlint)-disable|@ts-(?:expect-error|ignore|nocheck)|(?:istanbul|v8|c8|coverage)\s+ignore|prettier-ignore|oxfmt-ignore/
const exceptionFile = /^ci\/baselines\/(.+)\.json$/
interface Change {
  path: string
  oldMode: string
  mode: string
  before: () => string
  after: () => string
}

function git(cwd: string, args: string[]) {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function modeOf(path: string) {
  const stat = lstatSync(path)
  if (stat.isFile()) return stat.mode & 0o111 ? '100755' : '100644'
  return stat.isSymbolicLink() ? '120000' : 'unsupported'
}

function gitChanges(root: string, base: string, head?: string): Change[] {
  const fields = git(root, [
    'diff',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--raw',
    '--abbrev=40',
    '-z',
    ...(head ? [base + '...' + head] : [base]),
    '--',
  ]).split('\0')
  const changes: Change[] = []
  for (let index = 0; index < fields.length - 1; index += 2) {
    const match = /^:(\d+) (\d+) ([a-f\d]{40}) /.exec(fields[index])
    if (!match || !fields[index + 1]) throw Error('Invalid Git diff record')
    const [, oldMode, mode, oldBlob] = match
    const path = fields[index + 1]
    changes.push({
      path,
      oldMode,
      mode,
      before: () => git(root, ['show', oldBlob]),
      after: () =>
        head
          ? git(root, ['show', head + ':' + path])
          : readFileSync(join(root, path), 'utf8'),
    })
  }
  if (!head) {
    const status = git(root, [
      'status',
      '--porcelain=v1',
      '-z',
      '--untracked-files=all',
      '--no-renames',
    ])
    for (const line of status.split('\0').filter((line) => line.startsWith('?? '))) {
      const path = line.slice(3)
      changes.push({
        path,
        oldMode: '000000',
        mode: modeOf(join(root, path)),
        before: () => '',
        after: () => readFileSync(join(root, path), 'utf8'),
      })
    }
  }
  return changes
}

function directoryChanges(base: string, candidate: string) {
  function inventory(root: string, dir = '', result = new Map<string, string>()) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) inventory(root, path, result)
      else result.set(path, modeOf(join(root, path)))
    }
    return result
  }
  const before = inventory(base)
  const after = inventory(candidate)
  const changes: Change[] = []
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const oldMode = before.get(path) ?? '000000'
    const mode = after.get(path) ?? '000000'
    if (
      oldMode === mode &&
      (mode === '120000'
        ? readlinkSync(join(base, path)) === readlinkSync(join(candidate, path))
        : mode !== 'unsupported' &&
          readFileSync(join(base, path)).equals(readFileSync(join(candidate, path))))
    )
      continue
    changes.push({
      path,
      oldMode,
      mode,
      before: () => readFileSync(join(base, path), 'utf8'),
      after: () => readFileSync(join(candidate, path), 'utf8'),
    })
  }
  return changes
}

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))

function nativeAssertions(text: string) {
  const tokens = (
    text.match(
      /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\w$]+|[^\s]/g
    ) ?? []
  ).filter((token) => !token.startsWith('//') && !token.startsWith('/*'))
  const assertions: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    if (!/^(?:assert\w*|check|require)$/.test(tokens[i])) continue
    let j = i + 1
    if (tokens[j] !== '(') {
      if (tokens[i] !== 'assert') continue
      while (j < tokens.length && tokens[j] !== ';') j++
    } else {
      do {
        let depth = 0
        do {
          if (tokens[j] === '(') depth++
          if (tokens[j] === ')') depth--
          j++
        } while (depth > 0 && j < tokens.length)
        if (depth) throw Error('Unterminated native assertion')
        if (tokens[j] !== '.' || tokens[j + 2] !== '(') break
        j += 2
      } while (j < tokens.length)
    }
    assertions.push(tokens.slice(i, j).join(' '))
  }
  return assertions
}

function judge(changes: Change[]) {
  const violations: Violation[] = []
  const addedGates = new Set(
    changes.filter((c) => c.oldMode === '000000').map((c) => c.path)
  )
  for (const { path, oldMode, mode, before, after } of changes) {
    const issue = (rule: string, snippet: string) => {
      violations.push({ path, rule, snippet })
    }
    const protectedFile = protectedPath.test(path) || /\.sh$/.test(path)
    if (mode === '000000') {
      if (protectedFile) issue('protected-file', 'Protected file removed')
      continue
    }
    const existing = oldMode !== '000000'
    if (!/^100(?:644|755)$/.test(mode) || (existing && mode !== oldMode)) {
      if (protectedFile) issue('protected-mode', 'Protected file mode changed')
      continue
    }
    if (/\.(?:png|jpe?g|webp|tgz|jar|zip|snap)$/.test(path)) {
      if (existing && protectedFile)
        issue('binary-baseline', 'Protected snapshot or binary baseline replaced')
      continue
    }
    if (
      !protectedFile &&
      !source.test(path) &&
      !/\.(?:css|kt|java|sh|py|yml|yaml)$/.test(path)
    )
      continue
    const current = after()
    const old = existing ? before() : ''
    if (current.includes('\0') || old.includes('\0')) {
      if (protectedFile && existing) issue('binary-baseline', 'Protected binary changed')
      continue
    }
    if (source.test(path)) {
      if (protectedFile || suppression.test(current))
        sourceFacts(path, old, current, protectedFile, issue)
      continue
    }
    const comments = (text: string) =>
      text
        .split(/\r?\n/)
        .filter(
          (line) =>
            /(?:^|\s)(?:\/\/|\/\*|\*|#|<!--)\s*/.test(line) && suppression.test(line)
        )
        .map((line) => line.trim())
    for (const value of removed(comments(current), comments(old)))
      issue('suppression', value)
    if (/\.sh$|^\.(?:githooks|husky)\//.test(path)) {
      // Propagating the original status explicitly preserves the command and its failure.
      const added = removed(lines(current), lines(old))
      const propagated = added.map((line) =>
        line.replace(/ \|\| (?:exit|return) \$\?$/, '')
      )
      for (const line of removed(removed(lines(old), lines(current)), propagated))
        issue('shell-command', line)
    }
    if (path === '.github/CODEOWNERS') {
      for (const row of removed(lines(old), lines(current)))
        issue('code-owner', 'Removed ownership: ' + row)
      for (const row of lines(current)) {
        if (
          row.split(/\s+/).slice(1).join(' ') !== '@thestralui/maintainers' &&
          !lines(old).includes(row)
        )
          issue('code-owner', 'Missing gate maintainer: ' + row)
      }
    }
    const exception = exceptionFile.exec(path)
    if (exception) {
      try {
        const prior = existing ? JSON.parse(old) : { entries: [] }
        const next = JSON.parse(current)
        validateBaseline(prior)
        validateBaseline(next)
        const initial =
          !existing && addedGates.has('ci/probes/' + exception[1] + '.gate.ts')
        if (
          prior['retire-by'] &&
          (!next['retire-by'] || next['retire-by'] > prior['retire-by'])
        )
          issue('baseline', 'Retirement extended')
        for (const row of next.entries) {
          const was = prior.entries.find((e) => e.fingerprint === row.fingerprint)
          if (
            (!was && !initial) ||
            (was &&
              (row.path !== was.path ||
                row.rule !== was.rule ||
                row.expires > was.expires ||
                (row.count ?? 1) > (was.count ?? 1) ||
                (row['retire-by'] ?? '2027-03-01') > (was['retire-by'] ?? '2027-03-01')))
          )
            issue('baseline', row.path + ' gained or enlarged an exception')
        }
      } catch (error) {
        issue('baseline', String(error))
      }
    } else if (protectedFile && /\.(?:jsonc?|ya?ml)$/.test(path)) {
      dataFacts(path, old, current, issue)
    }
    if (protectedFile && path.endsWith('.py')) {
      const obligations: string[][] = JSON.parse(
        execFileSync(
          'python3',
          [
            '-I',
            '-c',
            [
              'import ast, json, sys',
              'def obligations(source):',
              '    nodes = ast.walk(ast.parse(source))',
              '    return [ast.dump(n.test if isinstance(n, (ast.If, ast.IfExp)) else n)',
              '            for n in nodes if isinstance(n, (ast.If, ast.IfExp, ast.Assert, ast.Raise))]',
              'print(json.dumps([obligations(s) for s in json.load(sys.stdin)]))',
            ].join('\n'),
          ],
          { input: JSON.stringify([old, current]), encoding: 'utf8' }
        )
      )
      for (const value of removed(obligations[0], obligations[1]))
        issue('gate-check', value.slice(0, 180))
    }
    if (protectedFile && /\.(?:java|kt|kts)$/.test(path)) {
      for (const value of removed(nativeAssertions(old), nativeAssertions(current)))
        issue('assertion', value)
    }
  }
  return { violations, notes: [changes.length + ' changed paths compared with the base'] }
}

export default {
  name: 'no-weakening',
  description: 'Compare test, gate, ownership and policy changes to the base.',
  async run() {
    return judge(gitChanges(process.cwd(), 'HEAD'))
  },
} satisfies Gate

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      candidate: { type: 'string' },
      base: { type: 'string' },
      head: { type: 'string' },
      'base-directory': { type: 'string' },
    },
  })
  if (!values.candidate) throw Error('A candidate checkout is required')
  const candidate = resolve(values.candidate)
  const baseDirectory = values['base-directory']
  let changes: Change[]
  if (baseDirectory && !values.base && !values.head) {
    changes = directoryChanges(resolve(baseDirectory), candidate)
  } else {
    const { base, head } = values
    if (
      baseDirectory ||
      !base ||
      !head ||
      ![base, head].every((value) => /^[a-f\d]{40}$/.test(value))
    )
      throw Error('Expected --base and --head with full commit SHAs')
    const trusted = dirname(dirname(import.meta.dir))
    const revision = (root: string) =>
      git(root, ['log', '-1', '--format=%H %T']).trim().split(' ')
    const [trustedCommit, trustedTree] = revision(trusted)
    const [candidateCommit, candidateTree] = revision(candidate)
    if (trustedCommit !== base || candidateCommit !== head)
      throw Error('Checked-out commits do not match the requested base/head')
    if (git(trusted, ['status', '--porcelain=v1', '-z', '--untracked-files=all']))
      throw Error('Trusted judge checkout must match the committed base tree')
    console.log('trusted commit=' + base + ' tree=' + trustedTree)
    console.log('candidate commit=' + head + ' tree=' + candidateTree)
    console.log('Comparing the candidate with its merge base with ' + base)
    changes = gitChanges(candidate, base, head)
  }
  const { violations, notes } = judge(changes)
  for (const v of violations) console.error(v.path + ' [' + v.rule + '] ' + v.snippet)
  for (const note of notes) console.log(note)
  process.exitCode = violations.length ? 1 : 0
}
