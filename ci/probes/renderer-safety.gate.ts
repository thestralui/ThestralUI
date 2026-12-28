import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transformSync } from 'esbuild'
import { parseSync, Visitor, type Node, type Expression, type Program } from 'oxc-parser'
import type { Violation } from '../../repo/ci/lib/exceptions'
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

// Resolve a single approved AST site, never an entire file or call name. The
// production transform can combine consecutive expressions into a sequence.
const bridge = 'code/core/constants/src/controlCapabilities.ts'
const loaderModule =
  'code/core/react-native-web-internals/src/modules/ImageLoader/index.tsx'

function bridgeDiagnostic(program: Program, text: (node: Node) => string) {
  // A host may not have subscribed yet. Log the fixed instruction once per
  // failure key. Only the application listener receives the rejection details.
  for (const fn of program.body) {
    if (fn.type !== 'FunctionDeclaration' || fn.id?.name !== 'reportFailure' || !fn.body)
      continue
    for (const guard of fn.body.body) {
      if (
        guard.type !== 'IfStatement' ||
        text(guard.test) !== '!state.reported.has(key)' ||
        guard.consequent.type !== 'BlockStatement'
      )
        continue
      const statements = guard.consequent.body
      const effects = statements.flatMap((stmt) => {
        if (stmt.type !== 'ExpressionStatement') return []
        const expr = stmt.expression
        return expr.type === 'SequenceExpression' ? expr.expressions : [expr]
      })
      const registered = effects.find((expr) => text(expr) === 'state.reported.add(key)')
      const log = effects.find(
        (expr) =>
          text(expr) ===
          'console.error("[ThestralUI] Native control failed. See onNativeControlFailure.")'
      )
      if (
        registered &&
        log &&
        registered.start < log.start &&
        statements.some(
          (stmt) =>
            stmt.start > log.start &&
            stmt.type === 'ForOfStatement' &&
            text(stmt.right) === 'state.listeners' &&
            text(stmt.body) === 'listener(failure);'
        )
      )
        return log.start
    }
  }
}

function callerImage(program: Program, text: (node: Node) => string) {
  // RN Web prefetch/getSize explicitly request an image. Only ImageLoader.load's
  // host image may use the caller's URI, unchanged and without a second request.
  for (const stmt of program.body) {
    if (
      stmt.type !== 'ExportNamedDeclaration' ||
      stmt.declaration?.type !== 'VariableDeclaration'
    )
      continue
    for (const binding of stmt.declaration.declarations) {
      if (key(binding.id) !== 'ImageLoader' || binding.init?.type !== 'ObjectExpression')
        continue
      for (const method of binding.init.properties) {
        if (
          method.type !== 'Property' ||
          key(method.key) !== 'load' ||
          method.value.type !== 'FunctionExpression' ||
          !method.value.body ||
          key(method.value.params[0]) !== 'uri'
        )
          continue
        const [guard, creation, result, ...rest] = method.value.body.body
        if (
          rest.length ||
          guard?.type !== 'IfStatement' ||
          !text(guard.test).includes('typeof window.Image') ||
          guard.consequent.type !== 'ReturnStatement' ||
          creation?.type !== 'VariableDeclaration' ||
          creation.kind !== 'const' ||
          creation.declarations.length !== 1 ||
          result?.type !== 'ReturnStatement' ||
          result.argument?.type !== 'SequenceExpression'
        )
          continue
        const image = creation.declarations[0]
        if (
          key(image.id) !== 'image' ||
          image.init?.type !== 'NewExpression' ||
          text(image.init) !== 'new window.Image()'
        )
          continue
        const [error, load, src, store, id, ...extra] = result.argument.expressions
        if (
          extra.length ||
          !error ||
          !load ||
          !id ||
          !text(error).startsWith('image.onerror = ') ||
          !text(load).startsWith('image.onload = ') ||
          src?.type !== 'AssignmentExpression' ||
          text(src) !== 'image.src = uri' ||
          store?.type !== 'AssignmentExpression' ||
          text(store) !== 'requests[id] = image' ||
          text(id) !== 'id'
        )
          continue
        // Exclude aliases, URI rewrites and extra transfers in either callback.
        const allowed = new Set([
          method.value.params[0].start,
          image.id.start,
          error.start,
          load.start,
          src.start,
          src.right.start,
          store.right.start,
        ])
        let unexpected = false
        new Visitor({
          MemberExpression(node) {
            if (text(node) === 'image.decode') allowed.add(node.start)
          },
          Identifier(node) {
            if (node.start < method.start || node.end > method.end) return
            if (
              (node.name === 'image' || node.name === 'uri') &&
              !allowed.has(node.start)
            )
              unexpected = true
          },
        }).visit(program)
        if (!unexpected) return image.init.start
      }
    }
  }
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
  const text = (node: Node) => code.slice(node.start, node.end)
  const diagnostic = path === bridge ? bridgeDiagnostic(parsed.program, text) : undefined
  const request = path === loaderModule ? callerImage(parsed.program, text) : undefined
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
        if (node.start !== diagnostic) report(node, 'renderer-console')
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
      if (memberName(node.callee) === 'Image' && node.start !== request)
        report(node, 'renderer-network')
    },
  }).visit(parsed.program)
  if (path === bridge && diagnostic === undefined)
    found.set('bridge', {
      path,
      rule: 'missing-redacted-bridge-diagnostic',
      snippet:
        'reportFailure must log one fixed instruction per key and notify the listener',
    })
  if (path === loaderModule && request === undefined)
    found.set('load', {
      path,
      rule: 'missing-caller-image-load',
      snippet: 'ImageLoader.load must send the original URI to one host image',
    })
  return [...found.values()]
}

export default {
  name: 'renderer-safety',
  description:
    'Check executable production renderer source for network, code evaluation, raw HTML and logging.',
  async run(root = process.cwd()) {
    const violations: Violation[] = []
    const files = ['code/{core,ui}', 'packages/content', 'packages/content/fonts']
      .flatMap((dir) => [
        ...new Bun.Glob(dir + '/*/src/**/*.{js,jsx,cjs,mjs,ts,tsx,cts,mts}').scanSync(
          root
        ),
      ])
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
