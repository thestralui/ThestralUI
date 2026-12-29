const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')
const { metroCompilerFixtures } = require('../../tests/e2e/native/compiler-fixtures')
const { withThestralUI } = require('@thestralui/metro-plugin')
// Find the project and workspace directories
const projectRoot = __dirname
// This can be replaced with `find-yarn-workspace-root`
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// rn 0.87 publishes polyfills through its package instead of rn-get-polyfills.
config.serializer.getPolyfills = ({ platform }) =>
  platform ? require('@react-native/js-polyfills')() : []

// watchman is flaky locally and adds nothing for ci - disable
config.resolver.useWatchman = false

// block unnecessary directories from metro file crawling
config.resolver.blockList = [
  /(?:packages|apps|tests)\/.*\/__tests__\//,
  /tests\/e2e\/maestro\/.*\/\.maestro\//,
]

// 1. Watch all files within the monorepo
// The dedicated Detox server must see the compiled module before its first
// crawl. Ordinary development and visual exports use the authored examples.
const compilerFixtures =
  process.env.DETOX_METRO_PORT || process.env.THESTRALUI_EMBEDDED_FIXTURES
    ? metroCompilerFixtures(projectRoot)
    : undefined
config.watchFolders = [monorepoRoot]
if (compilerFixtures) config.watchFolders.push(compilerFixtures.directory)
// Match the optional native peers linked into an offline visual shell.
// Resolve React, Expo and all ThestralUI packages from this checkout.
const visualPeers = process.env.NATIVE_VISUAL_PEERS
const visualModules = [
  'expo-blur',
  'react-native-gesture-handler',
  'react-native-screens',
]
if (visualPeers)
  config.watchFolders.push(...visualModules.map((name) => path.join(visualPeers, name)))
// 2. Let Metro know where to resolve packages and in what order
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]
// 3. Metro seems to be ignoring nested node_modules for packages in monorepo
//    root node_modules (e.g. importing `entities` from
//    `node_modules/parse5/...` should resolve to
//    `node_modules/parse5/node_modules/entities/...` but Metro resolves it to
//    `node_modules/entities/...` instead). This is a workaround to fix it.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fixture = compilerFixtures?.resolveRequest(context, moduleName, platform)
  if (fixture) return fixture
  if (visualPeers && visualModules.includes(moduleName.split('/')[0])) {
    return context.resolveRequest(context, path.join(visualPeers, moduleName), platform)
  }
  if (
    visualPeers &&
    context.originModulePath.startsWith(visualPeers + path.sep) &&
    !moduleName.startsWith('.') &&
    !path.isAbsolute(moduleName)
  ) {
    context = { ...context, originModulePath: path.join(projectRoot, 'index.js') }
  }
  // rn's top-level entry points rely on exports, unlike legacy deep imports.
  if (
    (platform === 'ios' || platform === 'android') &&
    /^react-native\/[^/]+$/.test(moduleName)
  ) {
    context = { ...context, unstable_enablePackageExports: true }
  }

  // rn 0.87 owns the registry; expo's legacy virtual registry splits asset ids.
  if (
    (platform === 'ios' || platform === 'android') &&
    /^@react-native\/assets-registry\/registry(\.js)?$/.test(moduleName)
  ) {
    return context.resolveRequest(
      context,
      require.resolve('react-native/asset-registry'),
      platform
    )
  }

  try {
    return context.resolveRequest(context, moduleName, platform)
  } catch (e) {
    // This isn't 100% safe, it only fixes build-time errors, but it cannot
    // fix runtime errors occurred due to incorrect resolution.
    const hierarchicalNodeModulesPaths = path
      .dirname(context.originModulePath)
      .split(path.sep)
      .map((_, i, parts) =>
        path.join('/', ...parts.slice(1, parts.length - i), 'node_modules')
      )

    console.info(
      `Metro failed to resolve "${moduleName}" from "${context.originModulePath}": ${e.message}. Retrying with manually specifying hierarchical node_modules paths: ${hierarchicalNodeModulesPaths.join(', ')}`
    )

    return context.resolveRequest(
      {
        ...context,
        nodeModulesPaths: [...hierarchicalNodeModulesPaths, ...context.nodeModulesPaths],
      },
      moduleName,
      platform
    )
  }
}

module.exports = withThestralUI(config, {
  components: ['thestralui'],
  config: './src/thestralui.config.ts',
  experimental: {
    // native fast path compiler emit. opt in per
    // metro session with THESTRALUI_NATIVE_FAST_PATH=1; with no engine set the
    // emitted wrapper falls back to the normal theme-hook path, so this only
    // changes behavior for cases that install @thestralui/nitro-style-engine
    nativeFastPath: process.env.THESTRALUI_NATIVE_FAST_PATH === '1',
  },
})
