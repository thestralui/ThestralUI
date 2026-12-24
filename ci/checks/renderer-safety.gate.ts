import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transformSync } from 'esbuild'
import { parseSync, Visitor, type Node, type Expression } from 'oxc-parser'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'

// These packages run in the CLI, editor or build process, outside the renderer.
const tools = new Set([
  'cli',
  'codemod-flat-values',
  'create-thestralui',
  'eslint-plugin',
  'generate-themes',
  'helpers-node',
  'language-service',
  'language-service-vscode',
  'to-tailwind',
])
const network = new Set([
  'fetch',
  'sendBeacon',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'WebTransport',
])
const networkModules =
  /^(?:node:)?(?:http|https|http2|net|tls|dgram)$|^(?:axios|undici|node-fetch|cross-fetch)(?:\/|$)/
const rawHTML = new Set([
  'dangerouslySetInnerHTML',
  'innerHTML',
  'outerHTML',
  'insertAdjacentHTML',
])

function key(node: Node | null | undefined) {
  if (node?.type === 'Identifier' || node?.type === 'JSXIdentifier') return node.name
  return node?.type === 'Literal' && typeof node.value === 'string' ? node.value : ''
}

function scanRenderer(path: string, source: string) {
  // Evaluate normal production defines and erase TS types before inspecting executable JS.
  const loader = path.endsWith('x')
    ? path.endsWith('tsx')
      ? 'tsx'
      : 'jsx'
    : path.endsWith('ts')
      ? 'ts'
      : 'js'
  const { code } = transformSync(source, {
    sourcefile: path,
    loader,
    jsx: 'preserve',
    minifySyntax: true,
    treeShaking: true,
    define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
  })
  const parsed = parseSync('renderer.jsx', code, { sourceType: 'unambiguous' })
  if (parsed.errors.length) throw Error(path + ': ' + parsed.errors[0].message)
  const found = new Map<string, Violation>()
  function report(node: Node, rule: string) {
    const site = enclosing.get(node.start) ?? node
    const snippet = code.slice(site.start, site.end)
    found.set(node.start + ':' + rule, { path, rule, snippet })
  }
  function reference(node: Node, name: string) {
    if (network.has(name)) report(node, 'renderer-network')
    if (name === 'eval' || name === 'Function') report(node, 'renderer-evaluation')
    if (rawHTML.has(name)) report(node, 'renderer-html')
  }
  function moduleIO(node: Node, specifier: string) {
    if (networkModules.test(specifier)) report(node, 'renderer-network')
  }
  function memberName(expr: Expression) {
    return expr.type === 'MemberExpression' ? key(expr.property) : key(expr)
  }
  const nonExecuting = new Set<number>()
  const enclosing = new Map<number, Node>()
  function context(node: Node) {
    enclosing.set(node.start, node)
  }
  new Visitor({
    BinaryExpression(node) {
      if (node.operator === 'instanceof' && key(node.right) === 'Function')
        nonExecuting.add(node.right.start)
    },
    JSXAttribute(node) {
      context(node)
    },
    CallExpression(node) {
      context(node)
    },
    NewExpression(node) {
      context(node)
    },
    AssignmentExpression(node) {
      context(node)
    },
    Property(node) {
      context(node)
    },
    MemberExpression(node) {
      // Retain the full invocation in exception fingerprints, including its arguments.
      const site = enclosing.get(node.start) ?? node
      enclosing.set(node.property.start, site)
    },
  }).visit(parsed.program)
  new Visitor({
    Identifier(node) {
      if (!nonExecuting.has(node.start)) reference(node, node.name)
    },
    MemberExpression(node) {
      const name = key(node.property)
      if (node.computed) reference(node, name)
      if (name === 'constructor') report(node, 'renderer-constructor')
      if (
        key(node.object) === 'console' ||
        memberName(node.object as Expression) === 'console'
      ) {
        report(node, 'renderer-console')
      }
    },
    VariableDeclarator(node) {
      if (node.init && memberName(node.init) === 'console')
        report(node, 'renderer-console')
    },
    Property(node) {
      if (node.key.type === 'Literal') reference(node, key(node.key))
      if (key(node.key) === 'constructor' && node.value.type === 'Identifier')
        report(node, 'renderer-constructor')
    },
    JSXAttribute(node) {
      reference(node, key(node.name))
    },
    ImportDeclaration(node) {
      moduleIO(node, key(node.source))
    },
    ExportNamedDeclaration(node) {
      if (node.source) moduleIO(node, key(node.source))
    },
    ExportAllDeclaration(node) {
      moduleIO(node, key(node.source))
    },
    ImportExpression(node) {
      if (node.source.type !== 'Literal') report(node, 'renderer-dynamic-import')
      else moduleIO(node, key(node.source))
    },
    CallExpression(node) {
      if (key(node.callee) === 'require') moduleIO(node, key(node.arguments[0]))
      if (
        node.callee.type === 'MemberExpression' &&
        key(node.callee.object) === 'Reflect' &&
        key(node.callee.property) === 'get' &&
        ['globalThis', 'window', 'self', 'global'].includes(key(node.arguments[0]))
      ) {
        report(node, 'renderer-global-reflection')
      }
    },
    NewExpression(node) {
      if (memberName(node.callee) === 'Image') report(node, 'renderer-network')
    },
  }).visit(parsed.program)
  return [...found.values()]
}

export default {
  name: 'renderer-safety',
  description:
    'Check executable production renderer source for network, code evaluation, raw HTML and logging.',
  async run(root = process.cwd()) {
    const violations: Violation[] = []
    const glob = new Bun.Glob('code/{core,ui}/*/src/**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}')
    const files = [...glob.scanSync(root)]
      .sort()
      .filter(
        (path) =>
          !(path.startsWith('code/core/') && tools.has(path.split('/')[2])) &&
          !/(?:\.(?:d|test|spec)\.[cm]?[jt]sx?$|\/(?:__tests__|tests?|__fixtures__|fixtures)\/)/.test(
            path
          )
      )
    if (!files.length) throw Error('No renderer source files found')
    for (const path of files)
      violations.push(...scanRenderer(path, readFileSync(join(root, path), 'utf8')))
    return {
      violations,
      notes: [files.length + ' production renderer sources inspected'],
    }
  },
} satisfies Gate
