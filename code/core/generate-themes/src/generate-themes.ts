import Module from 'node:module'
import { join } from 'node:path'

// resolver internals used to purge caches between invocations, absent from
// @types/node and, in _pathCache's case, from bun. imported rather than read
// off the ambient `module`, which does not exist when this package is loaded
// as ESM.
const ModuleInternals = Module as unknown as {
  _resolveFilename(request: string, ...args: any[]): string
  _pathCache?: Record<string, string>
}

let didRegisterOnce = false

export async function generateThemes(inputFile: string) {
  const inputFilePath = inputFile[0] === '.' ? join(process.cwd(), inputFile) : inputFile

  if (!didRegisterOnce) {
    didRegisterOnce = true
    const nodeResolve = ModuleInternals._resolveFilename
    // the unregsiter does basically nothing and keeps a process running
    require('esbuild-register/dist/node').register({
      hookIgnoreNodeModules: false,
    })
    // esbuild-register installs a tsconfig-paths hook that rewrites bare workspace
    // workspace specifiers can resolve to source-tree directories that node cannot load.
    // prefer real node
    // resolution (package exports) for bare specifiers, falling back to the
    // tsconfig-paths chain for packages whose dist isn't built.
    const chained = ModuleInternals._resolveFilename
    ModuleInternals._resolveFilename = function (request: string, ...args: any[]) {
      if (request[0] !== '.' && !request.startsWith('/')) {
        try {
          return nodeResolve.call(this, request, ...args)
        } catch {
          // fall through to the tsconfig-paths chain
        }
      }
      return chained.call(this, request, ...args)
    }
  } else {
    purgeCache(inputFilePath)
  }

  let og = process.env.THESTRALUI_KEEP_THEMES
  process.env.THESTRALUI_KEEP_THEMES = '1'

  try {
    const requiredThemes = require(inputFilePath)

    const themes =
      requiredThemes['default'] ||
      requiredThemes['themes'] ||
      requiredThemes[Object.keys(requiredThemes)[0]]

    const generatedThemes = generatedThemesToTypescript(themes)

    return {
      generated: generatedThemes,
    }
  } catch (err) {
    console.warn(
      ` ⚠️ Error running theme builder:\n`,
      (err as { stack?: unknown } | null)?.stack || err
    )
  } finally {
    process.env.THESTRALUI_KEEP_THEMES = og
  }
}

const themeSchemeKey = Symbol.for('thestralui.theme.scheme')

function themeIdentity(theme: Record<string, any>) {
  return JSON.stringify([theme, Reflect.get(theme, themeSchemeKey)])
}

function generatedThemesToTypescript(themes: Record<string, any>) {
  // Keep tokens local to this invocation. A process-wide set would emit
  // the previous run's colors into this run's `colors` array.
  const dedupedTokens = new Set<string>()
  const dedupedThemes = new Map<string, Record<string, string>>()
  const dedupedThemeToNames = new Map<string, string[]>()

  for (const name in themes) {
    const theme: Record<string, string> = themes[name]
    for (const value of Object.values(theme)) dedupedTokens.add(value)

    const key = themeIdentity(theme)
    if (dedupedThemes.has(key)) {
      dedupedThemeToNames.set(key, [...dedupedThemeToNames.get(key)!, name])
    } else {
      dedupedThemes.set(key, theme)
      dedupedThemeToNames.set(key, [name])
    }
  }

  if (!themes) {
    throw new Error(`Didn't find any themes exported or returned`)
  }

  const baseKeys = new Set(Object.keys(themes.light || themes[Object.keys(themes)[0]]))
  const themeKeys = [...dedupedThemes.values()].map((theme) => Object.keys(theme))
  const keys = [...new Set([...baseKeys, ...themeKeys.flat()])]
  // A uniform pack needs each key index only once, in the shared key table.
  const uniformKeys = themeKeys.every(
    (names) =>
      names.length === keys.length && names.every((key, index) => key === keys[index])
  )

  const baseTypeString = `export type Theme = {
${keys
  .map((key) => {
    return `  ${JSON.stringify(key)}${baseKeys.has(key) ? '' : '?'}: string;\n`
  })
  .join('')}
}`

  let out = `${baseTypeString}\n`

  // add in the helper function to generate a theme:
  out += `
function t(a: ${uniformKeys ? 'number[]' : '[number, number][]'}, scheme?: 'light' | 'dark') {
  let res: Record<string,string> = {}
  for (const [ki, vi] of ${uniformKeys ? 'a.entries()' : 'a'}) {
    res[ks[ki] as string] = colors[vi] as string
  }
  if (scheme) Object.defineProperty(res, Symbol.for('thestralui.theme.scheme'), { value: scheme })
  return res as Theme
}
`

  // add all token variables
  out += `export const colors = [\n`
  let index = 0
  const valueToIndex: Record<string, number> = Object.create(null)
  dedupedTokens.forEach((value) => {
    valueToIndex[value] = index
    index++
    out += `  '${value}',\n`
  })
  out += ']\n\n'

  // add all keys array
  out += `const ks = [\n`
  out += keys.map((k) => JSON.stringify(k)).join(',\n')
  out += `]\n\n`

  // add all themes
  let nameI = 0

  let themeTypes = `export type ThemeNames =`
  let exported = `export type Themes = Record<ThemeNames, Theme>\n\nexport const themes: Themes = {`

  dedupedThemes.forEach((theme) => {
    nameI++
    const key = themeIdentity(theme)
    const names = dedupedThemeToNames.get(key)!
    const name = `n${nameI}`
    const baseTheme = `const ${name} = ${objectToJsString(theme, keys, valueToIndex, uniformKeys)}`
    out += `\n${baseTheme}`
    names.forEach((n) => {
      exported += `\n  ${JSON.stringify(n)}: ${name},`
      themeTypes += `\n | ${JSON.stringify(n)}`
    })
  })

  out += `\n\n${themeTypes}\n\n${exported}\n}\n`

  return out
}

function objectToJsString(
  obj: Record<string, string>,
  keys: string[],
  valueToIndex: Record<string, number>,
  uniformKeys: boolean
) {
  let arrItems: string[] = []
  for (const key in obj) {
    const vi = valueToIndex[obj[key]]
    arrItems.push(uniformKeys ? String(vi) : `[${keys.indexOf(key)}, ${vi}]`)
  }
  const scheme = Reflect.get(obj, themeSchemeKey)
  return `t([${arrItems.join(',')}]${scheme === 'light' || scheme === 'dark' ? `, ${JSON.stringify(scheme)}` : ''})`
}

/**
 * Removes a module from the cache
 */
function purgeCache(moduleName: string) {
  // Traverse the cache looking for the files
  // loaded by the specified module name
  searchCache(moduleName, (mod) => {
    delete require.cache[mod.id]
  })

  const pathCache = ModuleInternals._pathCache
  if (!pathCache) {
    return
  }

  // Remove cached paths to the module.
  // Thanks to @bentael for pointing this out.
  Object.keys(pathCache).forEach((cacheKey) => {
    if (cacheKey.indexOf(moduleName) > 0) {
      delete pathCache[cacheKey]
    }
  })
}

/**
 * Traverses the cache to search for all the cached
 * files of the specified module name
 */
function searchCache(moduleName: string, callback: (mod: NodeModule) => void) {
  const root = require.cache[require.resolve(moduleName)]
  if (root) {
    // Recursively go over the results
    ;(function traverse(mod: NodeModule, depth = 0) {
      // avoid recursing too much
      if (depth > 10) return

      const children: NodeModule[] = mod.children
      for (const child of children) traverse(child, depth + 1)

      // Call the specified callback providing the
      // found cached module
      callback(mod)
    })(root)
  }
}
