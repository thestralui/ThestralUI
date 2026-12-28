const assert = require('node:assert/strict')
const { readFileSync, realpathSync, writeFileSync } = require('node:fs')
const { join, resolve } = require('node:path')

function runtimeTarget(conditions, mode) {
  if (typeof conditions === 'string') return conditions
  if (Array.isArray(conditions)) {
    return conditions.map((entry) => runtimeTarget(entry, mode)).find(Boolean)
  }
  for (const [key, value] of Object.entries(conditions ?? {})) {
    if (key === 'react-native' || key === mode || key === 'default') {
      const target = runtimeTarget(value, mode)
      if (target) return target
    }
  }
}

function rendererTargets(cwd, packages) {
  const targets = new Map()
  for (const name of packages) {
    const base = join(cwd, 'node_modules', name)
    const manifest = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8'))
    const exports = Object.keys(manifest.exports).some((key) => key.startsWith('.'))
      ? manifest.exports
      : { '.': manifest.exports }
    for (const [subpath, conditions] of Object.entries(exports)) {
      const requireTarget = runtimeTarget(conditions, 'require')
      const target = requireTarget ?? runtimeTarget(conditions, 'import')
      if (
        !target ||
        !/\.(?:[cm]?[jt]s|[jt]sx)$/.test(target) ||
        /\.d\.[cm]?ts$/.test(target)
      )
        continue
      // This setup entry registers the optional One router's portal and exports no renderer.
      if (name === '@thestralui/native' && subpath === './setup-one-portal') continue
      assert(
        !subpath.includes('*'),
        'Enumerate wildcard native renderer ' + name + '/' + subpath
      )
      const specifier = subpath === '.' ? name : name + '/' + subpath.slice(2)
      targets.set(specifier, {
        path: resolve(base, target),
        mode: requireTarget ? 'require' : 'import',
      })
    }
    assert(targets.has(name), name + ' has no native root')
  }
  return targets
}

function verifyBundle(cwd, targets, map) {
  const sources = new Set()
  function collect(part) {
    if (part.sections) {
      for (const section of part.sections) collect(section.map)
    } else {
      for (const source of part.sources) sources.add(resolve(cwd, source))
    }
  }
  collect(map)
  for (const [name, target] of targets) {
    assert(
      sources.has(target.path),
      'Metro bundle missing ' + name + ' at ' + target.path
    )
  }
}

async function build() {
  const cwd = realpathSync(__dirname)
  const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config')
  const metro = require('metro')
  const targets = rendererTargets(cwd, process.argv.slice(2))
  const imports = Array.from(targets, ([name, { mode }]) =>
    mode === 'require'
      ? 'require(' + JSON.stringify(name) + ')'
      : 'import ' + JSON.stringify(name)
  )
  writeFileSync(
    join(cwd, 'index.js'),
    [
      ...imports,
      "const { AppRegistry } = require('react-native')",
      "AppRegistry.registerComponent('PackedNative', () => require('./Screen').default)",
    ].join('\n')
  )
  const config = mergeConfig(getDefaultConfig(cwd), {
    projectRoot: cwd,
    watchFolders: [cwd],
    maxWorkers: 2,
    resolver: { useWatchman: false },
  })
  for (const platform of ['ios', 'android']) {
    const bundle = await metro.runBuild(config, {
      entry: 'index.js',
      platform,
      dev: false,
      minify: false,
      sourceMap: true,
      sourceMapUrl: platform + '.map',
    })
    assert(
      bundle.code.includes('PackedNative'),
      platform + ' bundle omitted AppRegistry entry'
    )
    const map = JSON.parse(bundle.map)
    verifyBundle(cwd, targets, map)
    console.log(platform + ' bundled ' + targets.size + ' native exports')
  }
}

module.exports = { rendererTargets, verifyBundle }
if (require.main === module) {
  build().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
