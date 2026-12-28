const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')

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

async function finalizeIslandScript(file, production) {
  let code = readFileSync(file, 'utf8')
  if (production) {
    code = (await compactIslandScript(code, file)).code
    writeFileSync(file, code)
  }
  return { file, hash: createHash('sha256').update(code).digest('hex').slice(0, 16) }
}

module.exports = { compactIslandScript, finalizeIslandScript }
