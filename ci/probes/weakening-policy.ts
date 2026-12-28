import { parseSync, Visitor, type Node } from 'oxc-parser'

type Issue = (rule: string, value: string) => void
const limit = /budget|limit|allowance|threshold|ceiling|slack|tolerance|^max(?:$|[A-Z_])/i
const floor = /floor|^min(?:$|[A-Z_])/i
const suppression =
  /(?:eslint|oxlint)-disable|@ts-(?:ignore|nocheck|expect-error)|(?:istanbul|v8|c8|coverage)\s+ignore|(?:prettier|oxfmt)-ignore/
const registry = /roster|matrix/i
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

export function removed(prior: string[], next: string[]) {
  const remaining = new Map<string, number>()
  for (const value of next) remaining.set(value, (remaining.get(value) ?? 0) + 1)
  return prior.filter((value) => {
    const count = remaining.get(value) ?? 0
    if (!count) return true
    remaining.set(value, count - 1)
    return false
  })
}

function identifier(node?: Node | null): string {
  if (node?.type === 'Identifier') return node.name
  if (node?.type === 'Literal') return String(node.value)
  if (node?.type === 'ChainExpression') return identifier(node.expression)
  if (node?.type === 'CallExpression') return identifier(node.callee)
  if (node?.type === 'MemberExpression')
    return identifier(node.object) + '.' + identifier(node.property)
  return ''
}

// Comparing syntax retains assertion operands and matchers across formatting and quote changes.
const syntax = (node: Node) =>
  JSON.stringify(node, (key, value) =>
    ['start', 'end', 'raw', 'parent'].includes(key)
      ? undefined
      : typeof value === 'bigint'
        ? String(value) + 'n'
        : value
  )

function collect(path: string, text: string, priorEachTitles?: Set<string>) {
  // Expo's packed consumer uses JSX in its JavaScript entry point.
  const parserPath =
    path === 'tests/packed-consumers/native/device/index.js' ? path + 'x' : path
  const parsed = parseSync(parserPath, text)
  if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
  const banned = parsed.comments
    .filter((c) => suppression.test(c.value))
    .map((c) => c.value.trim())
  const registrations: string[] = []
  const eachTitles = new Set<string>()
  const assertions: string[] = []
  const disabled: string[] = []
  const retries: string[] = []
  let conditions = 0
  let rejections = 0
  const limits = new Map<string, number[]>()
  const stack: string[] = []
  const scopes = new Set<Node>()
  const aliases = new Map<string, string>()
  const scoped = (value: string) => [...stack, value].join(' > ')
  function key(path: string) {
    const [first, ...rest] = path.split('.')
    return [aliases.get(first) ?? first, ...rest].join('.')
  }
  const runnerSettings =
    /(?:playwright|vitest|jest|detox).*config|\.detoxrc|\.(?:test|spec)\./i.test(path)
  function number(name: string, value?: Node | null) {
    if (name === 'retries' || name === 'retry') {
      if (runnerSettings && value && !(value.type === 'Literal' && value.value === 0))
        retries.push(scoped(name + '=' + syntax(value)))
    } else if (
      (limit.test(name) || floor.test(name)) &&
      value?.type === 'Literal' &&
      typeof value.value === 'number'
    ) {
      const id = scoped(name)
      limits.set(id, [...(limits.get(id) ?? []), value.value])
    }
  }
  const isGate = /(?:^|\/)(?:gates|checks|probes|rules)\/|(?:^|\/)check[-.]/.test(path)
  new Visitor({
    ImportSpecifier(node) {
      aliases.set(node.local.name, identifier(node.imported))
    },
    CallExpression(node) {
      const name = key(identifier(node.callee))
      if (
        /^(?:[xf](?:test|it|describe)|(?:test|it|describe|suite)(?:\.\w+)*\.(?:skip|skipIf|only|todo|fixme))$/.test(
          name
        )
      ) {
        // Attaching a suppression to a different test is a new suppression.
        disabled.push(
          scoped(name + ' ' + (node.arguments[0] ? syntax(node.arguments[0]) : ''))
        )
      }
      if (
        /^(?:jest|vi)\.retryTimes$/.test(name) &&
        !(node.arguments[0]?.type === 'Literal' && node.arguments[0].value === 0)
      ) {
        retries.push(scoped(name + ' ' + syntax(node)))
      }
      if (
        (/^(?:test|it|describe|suite)(?:\.(?:describe|serial|parallel|concurrent|each|skip|only|todo|fixme))*$/.test(
          name
        ) ||
          (/^(?:test|it|describe|suite)\.runIf$/.test(name) &&
            node.callee.type === 'CallExpression' &&
            node.callee.arguments[0])) &&
        node.arguments[0] &&
        node.callee.type !== 'TaggedTemplateExpression'
      ) {
        let label =
          node.arguments[0].type === 'Literal' &&
          typeof node.arguments[0].value === 'string'
            ? node.arguments[0].value
            : syntax(node.arguments[0])
        if (name.endsWith('.each') && node.callee.type === 'CallExpression') {
          eachTitles.add(label)
          if (priorEachTitles && !priorEachTitles.has(label)) {
            // Adding parameter values disambiguates a table's rows while retaining its title.
            const literalName = label.replace(/\$(\w+)/g, '$1')
            const prefix = label.replace(/[\s:,-]+(?:%[sdifjo#]|\$[\w.]+)$/, '')
            if (priorEachTitles.has(literalName)) label = literalName
            else if (priorEachTitles.has(prefix)) label = prefix
          }
        }
        if (name.endsWith('.runIf') && node.callee.type === 'CallExpression')
          label = 'if ' + syntax(node.callee.arguments[0]) + ' > ' + label
        registrations.push(scoped(label))
        stack.push(label)
        scopes.add(node)
      } else if (/^(?:expect|assert)(?:\.|$)/.test(name)) {
        assertions.push(scoped(name + ' ' + syntax(node)))
      }
    },
    'CallExpression:exit'(node) {
      if (scopes.has(node)) stack.pop()
    },
    VariableDeclarator(node) {
      number(identifier(node.id), node.init)
    },
    Property(node) {
      number(identifier(node.key), node.value)
    },
    AssignmentExpression(node) {
      if (node.left.type === 'MemberExpression')
        number(identifier(node.left.property), node.right)
    },
    IfStatement(node) {
      if (isGate && node.test.type !== 'Literal') conditions++
      stack.push('if ' + syntax(node.test))
      scopes.add(node)
    },
    'IfStatement:exit'(node) {
      if (scopes.has(node)) stack.pop()
    },
    ConditionalExpression(node) {
      if (isGate && node.test.type !== 'Literal') conditions++
    },
    ThrowStatement() {
      if (isGate) rejections++
    },
  }).visit(parsed.program)
  return {
    banned,
    registrations,
    eachTitles,
    assertions,
    disabled,
    retries,
    conditions,
    rejections,
    limits,
  }
}

export function sourceFacts(
  path: string,
  before: string,
  after: string,
  protectedFile: boolean,
  issue: Issue
) {
  const old = collect(path, before)
  const next = collect(path, after, old.eachTitles)
  function diff(rule: string, from: string[], to: string[]) {
    for (const value of removed(from, to)) issue(rule, value.slice(0, 180))
  }
  diff('suppression', next.banned, old.banned)
  if (!protectedFile) return
  diff('skipped-focused-test', next.disabled, old.disabled)
  diff('retry', next.retries, old.retries)
  diff('registration', old.registrations, next.registrations)
  diff('assertion', old.assertions, next.assertions)
  // Gate branches may be rewritten, but a drop in executable guard count needs review.
  if (next.conditions < old.conditions || next.rejections < old.rejections)
    issue('gate-check', 'Fewer gate conditions or rejection paths')
  for (const [name, values] of old.limits) {
    const current = next.limits.get(name) ?? []
    if (
      values.some(
        (value, i) =>
          current[i] === undefined ||
          (floor.test(name.split(' > ').at(-1)!)
            ? current[i] < value
            : current[i] > value)
      )
    )
      issue('limit', name)
  }
}

function compareWorkflow(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  issue: Issue
) {
  const oldJobs = isObject(before.jobs) ? before.jobs : {}
  const jobs = isObject(after.jobs) ? after.jobs : {}
  function commands(job: Record<string, unknown>) {
    const actions: string[] = []
    const shell: string[] = []
    const steps = Array.isArray(job.steps) ? job.steps : []
    if (typeof job.uses === 'string') {
      actions.push('job ' + job.uses)
      if (isObject(job.with))
        for (const [key, value] of Object.entries(job.with))
          actions.push(JSON.stringify(['job', job.uses, key, value]))
    }
    for (const step of steps) {
      const context = [
        step.if ?? null,
        step['continue-on-error'] || false,
        step['working-directory'] ?? null,
        step.shell ?? null,
      ]
      if (typeof step.uses === 'string') {
        actions.push(JSON.stringify([...context, step.uses]))
        if (isObject(step.with))
          for (const [key, value] of Object.entries(step.with))
            if (key !== 'script')
              actions.push(JSON.stringify([...context, step.uses, key, value]))
      }
      for (const script of [step.run, step.with?.script]) {
        if (typeof script !== 'string') continue
        for (const line of script
          .split(/\r?\n/)
          .map((s: string) => s.trim())
          .filter((s: string) => s && !s.startsWith('#'))) {
          shell.push(JSON.stringify([...context, step.uses ?? null, line]))
        }
      }
    }
    return { actions, shell }
  }
  for (const [name, prior] of Object.entries(oldJobs)) {
    const candidate = jobs[name]
    if (!isObject(prior) || !isObject(candidate)) {
      issue('workflow-job', name)
      continue
    }
    if (
      JSON.stringify(prior.if) !== JSON.stringify(candidate.if) ||
      (candidate['continue-on-error'] &&
        prior['continue-on-error'] !== candidate['continue-on-error'])
    )
      issue('workflow-job', name + ' condition changed')
    const old = commands(prior)
    const next = commands(candidate)
    for (const action of removed(old.actions, next.actions))
      issue('workflow-action', name + ' ' + action)
    for (const command of removed(old.shell, next.shell))
      issue('workflow-command', name + ' ' + command)
  }
}

export function dataFacts(path: string, before: string, after: string, issue: Issue) {
  const parse = (text: string): unknown =>
    /(?:tsconfig\.json|\.jsonc)$/.test(path)
      ? Bun.JSONC.parse(text)
      : path.endsWith('.json')
        ? JSON.parse(text)
        : Bun.YAML.parse(text)
  const old = before ? parse(before) : undefined
  const next = parse(after)
  if (path.startsWith('.github/workflows/') && isObject(old))
    compareWorkflow(old, isObject(next) ? next : {}, issue)
  if (
    /^\.github\/actions\/.*\/action\.ya?ml$/.test(path) &&
    isObject(old) &&
    isObject(old.runs)
  )
    compareWorkflow(
      { jobs: { action: old.runs } },
      { jobs: { action: isObject(next) ? next.runs : undefined } },
      issue
    )
  if (/\/(?:\.maestro|flows)\//.test(path)) {
    function assertions(node: unknown): string[] {
      if (Array.isArray(node)) return node.flatMap(assertions)
      if (!isObject(node)) return []
      return Object.entries(node).flatMap(([key, value]) =>
        /^(?:assert\w+|extendedWaitUntil)$/.test(key)
          ? [JSON.stringify([key, value])]
          : assertions(value)
      )
    }
    for (const obligation of removed(assertions(old), assertions(next)))
      issue('assertion', obligation)
  }
  if (path.endsWith('package.json') && isObject(old) && isObject(old.scripts)) {
    const scripts = isObject(next) && isObject(next.scripts) ? next.scripts : {}
    for (const [name, command] of Object.entries(old.scripts)) {
      if (
        /^(?:gate[s]?|lint|typecheck|test|check)(?::|$)/.test(name) &&
        !(
          typeof command === 'string' &&
          typeof scripts[name] === 'string' &&
          (scripts[name] === command ||
            // Removing a literal Vitest retry option retains the underlying test command.
            (/\bvitest\s/.test(command) &&
              scripts[name] === command.replace(/\s+--retry(?:=|\s+)\d+(?=\s|$)/g, '')) ||
            (scripts[name].startsWith(command + ' && ') &&
              !/[|;&\n]/.test(
                scripts[name].slice(command.length + 4).replaceAll(' && ', '')
              )))
        )
      )
        issue('script-command', name)
    }
  }
  const baseline = /baseline/i.test(path)
  const sizeBaseline = /(?:^|[-/])size-baseline\.json$/i.test(path)
  const hasRevision = (data: unknown) =>
    isObject(data) && ('commit' in data || 'tree' in data)
  if (sizeBaseline && (hasRevision(old) || hasRevision(next))) {
    const commit = isObject(next) && typeof next.commit === 'string' ? next.commit : ''
    const tree = isObject(next) && typeof next.tree === 'string' ? next.tree : ''
    if (
      !(commit === 'uncommitted'
        ? /^export-sha256:[a-f\d]{64}$/.test(tree)
        : /^[a-f\d]{40}$/.test(commit) &&
          /^(?:[a-f\d]{40}|worktree-sha256:[a-f\d]{64})$/.test(tree))
    )
      issue('baseline', 'Invalid size measurement commit and tree')
  }
  function walk(prior: unknown, current: unknown, trail: string[]) {
    const label = trail.join('.')
    const name = trail.at(-1) ?? ''
    const insideRoster = registry.test(path) || trail.some((k) => k === 'matrix')
    if (insideRoster && prior !== undefined && current === undefined)
      issue('registration', label)
    if (trail.at(-2) === 'rules') {
      const severity = (v: unknown) =>
        ({ error: 2, warn: 1, off: 0 })[
          String(Array.isArray(v) ? v[0] : v) as 'error' | 'warn' | 'off'
        ] ?? Number(Array.isArray(v) ? v[0] : v)
      if (
        prior !== undefined &&
        (current === undefined || severity(current) < severity(prior))
      )
        issue('lint-rule', label)
      if (current !== undefined && prior === undefined && severity(current) < 2)
        issue('lint-rule', label)
    }
    if (Array.isArray(current) && ['ignorePatterns', 'excludeFiles'].includes(name)) {
      for (const entry of removed(
        current.map(String),
        Array.isArray(prior) ? prior.map(String) : []
      ))
        issue('suppression', label + ' ' + entry)
    }
    if (
      typeof prior === 'number' &&
      (baseline || limit.test(path) || trail.some((k) => limit.test(k) || floor.test(k)))
    ) {
      if (
        typeof current !== 'number' ||
        !Number.isFinite(current) ||
        current < 0 ||
        (trail.some((k) => floor.test(k)) ? current < prior : current > prior)
      )
        issue('limit', label)
    }
    if (
      baseline &&
      old !== undefined &&
      prior === undefined &&
      current !== undefined &&
      !(sizeBaseline && trail.length === 1 && (name === 'commit' || name === 'tree'))
    )
      issue('baseline', 'New baseline entry ' + label)
    if (Array.isArray(prior) && insideRoster) {
      const encode = (value: unknown) => JSON.stringify(value)
      for (const value of removed(
        prior.map(encode),
        Array.isArray(current) ? current.map(encode) : []
      ))
        issue('registration', label + ' ' + value)
      return
    }
    if (
      isObject(prior) ||
      isObject(current) ||
      Array.isArray(prior) ||
      Array.isArray(current)
    ) {
      for (const k of new Set([
        ...Object.keys(Object(prior)),
        ...Object.keys(Object(current)),
      ])) {
        walk(
          isObject(prior) || Array.isArray(prior)
            ? (prior as Record<string, unknown>)[k]
            : undefined,
          isObject(current) || Array.isArray(current)
            ? (current as Record<string, unknown>)[k]
            : undefined,
          [...trail, k]
        )
      }
    }
  }
  walk(old, next, [])
}
