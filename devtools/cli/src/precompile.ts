import {
  CompilerFrontend,
  createTsconfigPathsMatcher,
  loadThestralUI,
  compilerProjectStamp,
  type CompilerProject,
} from '@thestralui/static'
import type { ThestralUIOptions } from '@thestralui/types'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

// Keep the Node host inside the CLI package until the compiler entry points merge.
export function createPrecompiler(
  root: string,
  buildOptions: ThestralUIOptions,
  hostVersion: string
) {
  const require = createRequire(
    typeof __filename === 'string' ? __filename : import.meta.url
  )
  const tsconfigPaths = createTsconfigPathsMatcher(undefined, root)
  const resolveCompilerId = (specifier: string, importer: string): string | null => {
    for (const candidate of tsconfigPaths?.(specifier) ?? []) {
      try {
        const resolved = require.resolve(candidate, {
          paths: [dirname(importer), root],
        })
        if (!resolved.endsWith('.d.ts')) return resolved
      } catch {
        // Try the next resolution strategy when this candidate is unavailable.
      }
    }
    try {
      return require.resolve(specifier, { paths: [dirname(importer), root] })
    } catch {
      return null
    }
  }
  const compilerFrontends = new Map<'web' | 'native', CompilerFrontend>()
  const compilerProjects = new Map<'web' | 'native', CompilerProject>()

  const prepareTarget = async (target: 'web' | 'native') => {
    const targetOptions = {
      ...buildOptions,
      platform: target,
    } satisfies ThestralUIOptions
    const projectInfo = await loadThestralUI(targetOptions)
    if (!projectInfo) throw new Error(`Unable to load ThestralUI for the ${target} build`)
    const componentModules = [
      ...new Set(['@thestralui/core', ...(targetOptions.components ?? [])]),
    ].map((moduleName) => {
      const id = resolveCompilerId(moduleName, join(root, '__thestralui_cli__.tsx'))
      if (!id) throw new Error(`Unable to resolve compiler component ${moduleName}`)
      return { moduleName, id }
    })
    compilerProjects.set(target, {
      projectInfo,
      componentModules,
      generation: createHash('sha256')
        .update(target)
        .update('\0')
        .update(buildOptions.config ?? 'thestralui.config.ts')
        .update('\0')
        .update(JSON.stringify(targetOptions.components ?? []))
        .update('\0')
        .update(String(!!targetOptions.disablePartialExtraction))
        .update('\0')
        .update(
          String(target === 'native' && !!targetOptions.experimental?.nativeFastPath)
        )
        .digest('hex'),
      disablePartialExtraction: targetOptions.disablePartialExtraction,
      experimentalNativeFastPath:
        target === 'native' && targetOptions.experimental?.nativeFastPath === true,
      cacheStamp: compilerProjectStamp({
        stampSources: projectInfo.stampSources ?? [],
        hostVersions: [hostVersion],
        target,
        componentModules,
        disablePartialExtraction: !!targetOptions.disablePartialExtraction,
        experimentalNativeFastPath:
          target === 'native' && targetOptions.experimental?.nativeFastPath === true,
        zeroRuntime: false,
        development: process.env.NODE_ENV === 'development',
      }),
    })
    compilerFrontends.set(target, new CompilerFrontend())
  }

  const compileTarget = async (
    target: 'web' | 'native',
    sourcePath: string,
    source: string
  ) => {
    const compiler = compilerFrontends.get(target)!
    const project = compilerProjects.get(target)!
    return compiler.compile({
      id: sourcePath,
      source,
      root,
      target,
      project,
      resolve: async (specifier, importer) => {
        const id = resolveCompilerId(specifier, importer)
        return id ? { id, external: id.includes('/node_modules/') } : null
      },
      load: async (id) => {
        try {
          return await readFile(id.split(/[?#]/, 1)[0]!, 'utf8')
        } catch {
          return null
        }
      },
    })
  }

  return { prepareTarget, compileTarget }
}
