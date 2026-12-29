async function compactIslandScript(code, filename, sourceMap, reserved) {
  const { transform } = require('@swc/core')
  return transform(code, {
    filename,
    swcrc: false,
    configFile: false,
    isModule: false,
    minify: true,
    sourceMaps: !!sourceMap,
    inputSourceMap: sourceMap || false,
    jsc: {
      target: 'esnext',
      minify: { compress: true, mangle: { reserved }, format: { comments: 'some' } },
    },
  })
}

module.exports = { compactIslandScript }
