import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript-ast'
import { collectImports, type Workspace } from '../../../ci/probes/architecture/project'
import type { Emit } from './syntax'

export function parseFile(root: string, pkg: Workspace, path: string) {
  const name = join(root, path)
  const ast = ts.createSourceFile(
    name,
    readFileSync(name, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  return { pkg, path, ast, imports: collectImports(ast) }
}

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.Preserve,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.esnext.d.ts'],
  types: [],
  strict: true,
}

// An empty types list prevents ambient packages being pulled in implicitly.
// Also reject explicit references, which otherwise restore the missing libraries.
function portableHost() {
  const host = ts.createCompilerHost(options)
  const forbidden = /(?:^|\/)(?:lib\.dom(?:\.[^/]+)?\.d\.ts|(?:@types\/)?react-native\/)/
  const getSource = host.getSourceFile
  host.getSourceFile = (name, ...args) =>
    forbidden.test(name) ? undefined : getSource(name, ...args)
  return host
}

function report(root: string, program: ts.Program, emit: Emit) {
  for (const error of ts.getPreEmitDiagnostics(program)) {
    const path = error.file ? relative(root, error.file.fileName) : 'packages'
    emit(path, 'declarations', ts.flattenDiagnosticMessageText(error.messageText, ' '))
  }
}

export function compilePortable(root: string, paths: string[], emit: Emit) {
  const program = ts.createProgram(
    paths.map((path) => join(root, path)),
    options,
    portableHost()
  )
  report(root, program, emit)
}

// Check freshly emitted declarations even on a clean checkout. Hide the input
// files on the second pass, otherwise TS preferentially resolves a .ts sibling
// and a missing or invalid declaration can go unnoticed.
export function emitPortable(root: string, paths: string[], emit: Emit) {
  const inputs = new Set(paths.map((path) => join(root, path)))
  const source = ts.createProgram(
    [...inputs],
    { ...options, declaration: true, emitDeclarationOnly: true },
    portableHost()
  )
  report(root, source, emit)
  const outputs = new Map<string, string>()
  source.emit(undefined, (path, text) => outputs.set(path, text))
  const host = portableHost()
  const { fileExists, readFile } = host
  host.fileExists = (name) => outputs.has(name) || (!inputs.has(name) && fileExists(name))
  host.readFile = (name) =>
    outputs.get(name) ?? (inputs.has(name) ? undefined : readFile(name))
  const declarations = ts.createProgram([...outputs.keys()], options, host)
  report(root, declarations, emit)
  const checker = declarations.getTypeChecker()
  for (const input of inputs) {
    const path = input.replace(/\.([cm]?ts)x?$/, '.d.$1')
    const file = declarations.getSourceFile(path)
    if (!file) {
      emit(relative(root, input), 'declarations', 'No declaration emitted')
      continue
    }
    // React supplies empty ambient DOM interfaces when lib.dom is absent.
    // Reject references to these stubs, but allow local names and React types.
    function visit(node: ts.Node) {
      if (
        ts.isIdentifier(node) &&
        checker
          .getSymbolAtLocation(node)
          ?.declarations?.some((decl) =>
            decl.getSourceFile().fileName.endsWith('/@types/react/global.d.ts')
          )
      )
        emit(relative(root, path), 'declarations', 'DOM type ' + node.text)
      ts.forEachChild(node, visit)
    }
    visit(file)
  }
}
