import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript-api'
import { marked } from 'marked'
import manifest from './package.json'

const docs = join(import.meta.dir, '../../docs/components')
const publicDocs = join(docs, 'public')
const exampleDir = join(import.meta.dir, 'examples')
const metadata = ['summary', 'variants', 'accessibility'] as const

export function checkExamples(expected: string[], actual: string[]) {
  const missing = expected.filter((id) => !actual.includes(id))
  const extra = actual.filter((id) => !expected.includes(id))
  if (missing.length || extra.length) {
    throw Error(
      `Demo inventory mismatch. Missing [${missing.join(', ')}], extra [${extra.join(', ')}]`
    )
  }
}

function readExample(id: string) {
  const path = join(exampleDir, id + '.tsx')
  const source = readFileSync(path, 'utf8')
  const file = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  const links: string[] = []
  function visit(node: ts.Node) {
    if (ts.isJsxAttribute(node) && ['href', 'src'].includes(node.name.getText(file))) {
      const value = node.initializer
      const text = value && ts.isJsxExpression(value) ? value.expression : value
      if (text && ts.isStringLiteralLike(text)) links.push(text.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  const notes = { summary: '', variants: '', accessibility: '' }
  const usage = []
  let demo = false
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) {
      const specifier = statement.moduleSpecifier
      if (
        !ts.isStringLiteral(specifier) ||
        (!/^(react|thestralui(?:\/[\w-]+)?)$/.test(specifier.text) &&
          !(id === 'reorderable-list' && specifier.text === 'thestralui/glass/native') &&
          !(id === 'rich-text' && specifier.text === 'thestralui/rich-text/viewer') &&
          !(
            id === 'fast-list' &&
            specifier.text === '@legendapp/list/react' &&
            manifest.dependencies['@legendapp/list']
          ))
      ) {
        throw Error(`${path}: unsupported example import ${specifier.getText(file)}`)
      }
    }
    if (ts.isVariableStatement(statement)) {
      const decl = statement.declarationList.declarations[0]
      const name = metadata.find((key) => key === decl.name.getText(file))
      if (name) {
        if (!decl.initializer || !ts.isStringLiteralLike(decl.initializer))
          throw Error(`${path}: expected ${name} text`)
        notes[name] = decl.initializer.text
        continue
      }
    }
    if (
      ts.isFunctionDeclaration(statement) &&
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
    )
      demo = true
    usage.push(statement.getFullText(file))
  }
  if (!demo || metadata.some((key) => !notes[key].trim()))
    throw Error(`${path}: incomplete example`)
  return { id, links, ...notes, usage: usage.join('').trim() }
}

export function declarationTable(id: string, directory?: string) {
  const table = directory
    ? join(directory, id, 'props.generated.md')
    : join(docs, 'shared', id + '.generated.md')
  if (!existsSync(table)) throw Error('Missing declaration table for ' + id)
  const markdown = readFileSync(table, 'utf8')
  const body = markdown
    .replace(/^#[^\n]*\n/, '')
    .replace(
      /\(\.\.\/\.\.\/shared\/(base-(?:view|text))\.generated\.md\)/g,
      '(/props/$1/)'
    )
  return marked.parse(body, { async: false })
}

export function readCatalog() {
  const ids = readdirSync(publicDocs).filter((id) =>
    existsSync(join(publicDocs, id, 'contract.md'))
  )
  if (!ids.length) throw Error('Missing component contracts')
  checkExamples(
    ids,
    readdirSync(exampleDir)
      .filter((name) => name.endsWith('.tsx'))
      .map((name) => name.slice(0, -4))
  )
  return ids
    .sort((a, b) => a.localeCompare(b))
    .map((id) => ({
      ...readExample(id),
      props: declarationTable(id, publicDocs),
    }))
}
