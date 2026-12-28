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

// An empty "types" list prevents ambient packages being pulled in implicitly.
// Also reject explicit references, which otherwise restore the missing libraries.
export function compilePortable(root: string, paths: string[], emit: Emit) {
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.Preserve,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.esnext.d.ts'],
    types: [],
    noEmit: true,
    strict: true,
  }
  const host = ts.createCompilerHost(options)
  const forbidden = /(?:^|\/)(?:lib\.dom(?:\.[^/]+)?\.d\.ts|(?:@types\/)?react-native\/)/
  const getSource = host.getSourceFile
  host.getSourceFile = (name, ...args) =>
    forbidden.test(name) ? undefined : getSource(name, ...args)
  const program = ts.createProgram(
    paths.map((path) => join(root, path)),
    options,
    host
  )
  for (const error of ts.getPreEmitDiagnostics(program)) {
    const path = error.file ? relative(root, error.file.fileName) : 'packages'
    emit(path, 'declarations', ts.flattenDiagnosticMessageText(error.messageText, ' '))
  }
}
