import { globSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript-api'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../../apps/harness/', import.meta.url))
const requireApp = createRequire(
  new URL('../../apps/harness/package.json', import.meta.url)
)
const syntax = ['ts', 'tsx', 'js', 'jsx', 'cjs', 'mjs', 'cts', 'mts']

// Knip consumes the same source on each pass. Resolve only relative imports
// with platform alternatives, before Knip computes reachability and export use.
export function platformCompilers(platform) {
  const alternatives = new Set(
    globSync(
      '{packages/**,tests/{components,core,monorepo,text,packages/*},devtools/{cli,compiler,create-thestralui,editor/language-service,editor/vscode,eslint-plugin}}/src/**/*.{android,ios,native,web}.{' +
        syntax +
        '}'
    ).map((path) => resolve(path).replace(/\.(?:android|ios|native|web)\.[^.]+$/, ''))
  )
  if (!alternatives.size) return {}
  const resolveImport = platform === 'web' ? webResolver() : nativeResolver(platform)
  function compile(source, file) {
    let result = source
    for (const { fileName, pos, end } of ts
      .preProcessFile(source, true, true)
      .importedFiles.reverse()) {
      if (!fileName.startsWith('.')) continue
      const stem = resolve(dirname(file), fileName)
      if (!alternatives.has(stem) && !alternatives.has(resolve(stem, 'index'))) continue
      const path = relative(dirname(file), resolveImport(file, fileName))
      const specifier = path.startsWith('.') ? path : './' + path
      result = result.slice(0, pos + 1) + specifier + result.slice(end + 1)
    }
    return result
  }
  return Object.fromEntries(syntax.map((ext) => [ext, compile]))
}

function webResolver() {
  const requireWebpack = createRequire(requireApp.resolve('webpack/package.json'))
  const lookup = requireWebpack('enhanced-resolve').create.sync({
    extensions: requireApp('./web-extensions.cjs'),
  })
  return (file, specifier) => lookup(dirname(file), specifier)
}

function nativeResolver(platform) {
  const requireExpo = createRequire(requireApp.resolve('expo/metro-config'))
  const requireConfig = createRequire(requireExpo.resolve('@expo/metro-config'))
  const metro = requireConfig('@expo/metro/metro-resolver')
  const context = {
    sourceExts: requireApp('expo/metro-config').getDefaultConfig(app).resolver.sourceExts,
    preferNativePlatform: true,
    getPackageForModule: () => null,
    getPackage: () => null,
    assetExts: new Set(),
    mainFields: [],
    fileSystemLookup(path) {
      const file = statSync(path, { throwIfNoEntry: false })
      if (!file) return { exists: false }
      return { exists: true, realPath: path, type: file.isFile() ? 'f' : 'd' }
    },
  }
  return (file, specifier) => {
    const result = metro.resolve(
      { ...context, originModulePath: file },
      specifier,
      platform
    )
    if (result.type !== 'sourceFile')
      throw Error('Expected a source module for ' + specifier)
    return result.filePath
  }
}
