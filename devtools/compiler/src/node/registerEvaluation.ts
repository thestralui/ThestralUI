import Module from 'node:module'
import { register } from 'esbuild-register/dist/node'

const loader = Module as unknown as {
  _resolveFilename(request: string, ...args: any[]): string
  _extensions: Record<string, unknown>
}

/** A synchronous evaluation may borrow the host's loader only until it returns. */
export function registerEvaluation(hookMatcher?: (file: string) => boolean) {
  const resolve = loader._resolveFilename
  const extensions = { ...loader._extensions }
  const sourceMaps = process.sourceMapsEnabled
  let registration: ReturnType<typeof register> | undefined

  function restore() {
    try {
      registration?.unregister()
    } finally {
      // The register library stacks two .js handlers and can leave one behind.
      loader._resolveFilename = resolve
      for (const name of ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.mts', '.cts']) {
        if (name in extensions) loader._extensions[name] = extensions[name]
        else delete loader._extensions[name]
      }
      if (typeof sourceMaps === 'boolean' && process.sourceMapsEnabled !== sourceMaps)
        process.setSourceMapsEnabled(sourceMaps)
    }
  }

  try {
    registration = register({
      hookIgnoreNodeModules: false,
      hookMatcher,
      define: {
        // Supplying defines replaces the register library's default URL binding.
        'import.meta.url': '__esbuild_register_import_meta_url__',
        __DEV__: String(process.env.NODE_ENV === 'development'),
        'process.env.THESTRALUI_KEEP_THEMES': '"1"',
      },
    })
    const chained = loader._resolveFilename
    loader._resolveFilename = function (request, ...args) {
      // Respect package exports before tsconfig-paths can redirect a workspace
      // package to a directory. Theme builders also accept local path aliases.
      if (/^(?:@thestralui\/|thestralui(?:\/|$))/.test(request))
        return resolve.call(this, request, ...args)
      if (!hookMatcher && request[0] !== '.' && !request.startsWith('/')) {
        try {
          return resolve.call(this, request, ...args)
        } catch {
          // A tsconfig alias may still resolve it.
        }
      }
      return chained.call(this, request, ...args)
    }
    return restore
  } catch (error) {
    restore()
    throw error
  }
}
