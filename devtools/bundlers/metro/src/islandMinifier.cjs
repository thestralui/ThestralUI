const path = require('node:path')
const { TraceMap, decodedMappings } = require('@jridgewell/trace-mapping')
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
  if (!result.map) return { code: result.code }

  // Inlining a pure factory can leave a generated position beyond the end of
  // the compacted line. Metro appends a segment at the actual end of every
  // module. Keep the first pass and its matching map if that would go backwards.
  const map = JSON.parse(result.map)
  const lines = result.code.split(/\r\n?|\n|\u2028|\u2029/)
  for (const [index, segments] of decodedMappings(new TraceMap(map)).entries()) {
    const last = segments.at(-1)
    if (last && last[0] > (lines[index]?.length ?? -1)) return output
  }
  return { code: result.code, map }
}
