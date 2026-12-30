import { join, relative } from 'node:path'
import { readFile } from 'node:fs/promises'
import ts from 'typescript-api'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import {
  bindingType,
  componentProps,
  withPackedDeclarations,
  type Declarations,
  type DeclarationModule,
} from './api-public-contracts-declarations'

// React Native's generated DOM base is the built-in Object constructor. Its
// (value?: any) call signature is not a component prop. The package exposes
// this name only through type-only barrels, including the legacy condition.
function isNativeObjectBase(
  { pkg, file, subpath }: DeclarationModule,
  declaration: ts.Declaration,
  { program, checker }: Declarations
) {
  if (
    pkg.name !== '@thestralui/ui' ||
    subpath !== './styling/types/native/index' ||
    ![
      'types/styling/types/native/index.d.ts',
      'types/styling/types/native/legacy.d.ts',
    ].includes(relative(pkg.packed, file.fileName)) ||
    relative(pkg.packed, declaration.getSourceFile().fileName) !==
      'types/styling/types/native/generated.d.ts' ||
    !ts.isVariableDeclaration(declaration) ||
    !ts.isIdentifier(declaration.name) ||
    declaration.name.text !== 'ReadOnlyNodeBase' ||
    !ts.isVariableDeclarationList(declaration.parent) ||
    !(declaration.parent.flags & ts.NodeFlags.Const) ||
    !declaration.type ||
    !ts.isTypeQueryNode(declaration.type) ||
    !ts.isIdentifier(declaration.type.exprName) ||
    declaration.type.exprName.text !== 'Object'
  )
    return false
  const base = checker.getSymbolAtLocation(declaration.type.exprName)?.valueDeclaration
  return (
    !!base &&
    program.isSourceFileDefaultLibrary(base.getSourceFile()) &&
    file.statements.every(
      (node) =>
        ts.isTypeAliasDeclaration(node) ||
        (ts.isExportDeclaration(node) && node.isTypeOnly)
    )
  )
}

export async function audit(data: Declarations) {
  const { packages, checker, modules } = data
  const violations: Violation[] = []
  const seen = new Set<string>()
  const expected: Record<string, Record<string, unknown>> = JSON.parse(
    await readFile('tests/consumers/api-types/consumer-cases.json', 'utf8')
  )
  const properties = new Map<ts.Type, Set<string>>()
  let inspected = 0
  for (const mod of modules) {
    const { pkg, subpath, file, exports } = mod
    const surface = [pkg.name, subpath, file.fileName].join(':')
    if (seen.has(surface)) continue
    seen.add(surface)
    const path = join(pkg.dir, relative(pkg.packed, file.fileName))
    const cases = expected[pkg.name + subpath.slice(1)] ?? {}
    for (const binding of exports) {
      inspected++
      const { type, declaration } = bindingType(checker, binding)
      const report = (rule: string, part: string) =>
        violations.push({
          path,
          rule,
          snippet: `${pkg.name} ${subpath} ${binding.name}${part}`,
        })
      if (type.flags & ts.TypeFlags.Any) {
        report('any-export', '')
        continue
      }
      if (
        Object.hasOwn(cases, binding.name) &&
        !type.getCallSignatures().length &&
        !type.getConstructSignatures().length
      )
        report('non-callable-component', '')
      if (!/^[A-Z]/.test(binding.name)) continue
      if (
        binding.name === 'ReadOnlyNodeBase' &&
        isNativeObjectBase(mod, declaration, data)
      )
        continue
      const cached = properties.get(type)
      if (cached) {
        for (const prop of cached) report('any-component-prop', prop)
        continue
      }
      const found = new Set<string>()
      for (const props of componentProps(checker, binding)) {
        if (props.flags & ts.TypeFlags.Any) found.add('(props)')
        for (const variant of props.isUnion() ? props.types : [props]) {
          for (const prop of variant.getProperties()) {
            if (
              checker.getTypeOfSymbolAtLocation(prop, declaration).flags &
              ts.TypeFlags.Any
            ) {
              found.add('.' + prop.name)
            }
          }
        }
      }
      properties.set(type, found)
      for (const prop of found) report('any-component-prop', prop)
    }
  }
  return {
    violations,
    notes: [
      `Inspected ${inspected} binding exports in ${packages.length} public packages.`,
    ],
  }
}

export default {
  name: 'api-public-contracts-public-types',
  description:
    'Check the type of each public binding and each top-level UI prop in packed declarations.',
  run: () => withPackedDeclarations(audit),
} satisfies Gate
