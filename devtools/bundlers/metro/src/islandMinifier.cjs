const path = require('node:path')
const { createRequire } = require('node:module')
const { compactIslandScript } = require(
  path.join(
    path.dirname(require.resolve('@thestralui/compiler/package.json')),
    'src/static/node/island-script.cjs'
  )
)

const metroRequire = createRequire(require.resolve('metro/package.json'))
const workerRequire = createRequire(
  metroRequire.resolve('metro-transform-worker/package.json')
)
const optimize = workerRequire('metro-minify-terser')

module.exports = async function islandMinifier(options) {
  const output = await optimize(options)
  const result = await compactIslandScript(
    output.code,
    options.filename,
    output.map && JSON.stringify(output.map),
    options.reserved
  )
  return result.map
    ? { code: result.code, map: JSON.parse(result.map) }
    : { code: result.code }
}
