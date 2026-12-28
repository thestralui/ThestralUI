import {
  resolutionKey,
  resolvedModuleId,
  type HostResolvedProject,
  type ProjectInput,
  type ResolvedModuleId,
} from '@thestralui/compiler-core'

export function hostResolvedProjectFromInput(project: ProjectInput): HostResolvedProject {
  const importsById = new Map<
    ResolvedModuleId,
    { specifier: string; resolvedId: ResolvedModuleId }[]
  >()
  for (const [key, value] of project.resolutions) {
    const separator = key.indexOf('\0')
    const id = resolvedModuleId(key.slice(0, separator))
    const specifier = key.slice(separator + 1)
    const imports = importsById.get(id) ?? []
    imports.push({ specifier, resolvedId: resolvedModuleId(value) })
    importsById.set(id, imports)
  }
  return {
    modules: [...project.files].map(([id, source]) => {
      const resolvedId = resolvedModuleId(id)
      return {
        id: resolvedId,
        source,
        imports: importsById.get(resolvedId) ?? [],
      }
    }),
  }
}

export function createGeneratedProject(size = 1_000): ProjectInput {
  if (size < 4 || size % 2 !== 0) {
    throw new Error(
      'Generated analyzer graph must contain an even number of at least four modules'
    )
  }

  const files = new Map<string, string>()
  const resolutions = new Map<string, string>()
  const secondRoot = size / 2
  files.set('/generated/module-0.ts', 'export const value0 = 1\n')
  files.set(`/generated/module-${secondRoot}.ts`, `export const value${secondRoot} = 1\n`)

  for (let index = 1; index < size; index++) {
    if (index === secondRoot) continue
    const id = `/generated/module-${index}.ts`
    const rootIndex = index < secondRoot ? 0 : secondRoot
    const root = `/generated/module-${rootIndex}.ts`
    files.set(
      id,
      `import { value${rootIndex} } from '#root'\nexport const value${index} = value${rootIndex} + ${index - rootIndex}\n`
    )
    resolutions.set(resolutionKey(id, '#root'), root)
  }

  return { files, resolutions }
}
