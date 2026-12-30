const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')
const { compactIslandScript } = require('../adapters/swc.cjs')

async function finalizeIslandScript(file, production) {
  let code = readFileSync(file, 'utf8')
  if (production) {
    // The browser bundlers leave different expressions around imports and
    // module wrappers. Simplify the linked script before the final naming
    // pass, keeping shared globals, callback arity and license comments.
    const script = await require('esbuild').transform(code, {
      sourcefile: file,
      minifySyntax: true,
      legalComments: 'inline',
    })
    code = (await compactIslandScript(script.code, file)).code
    writeFileSync(file, code)
  }
  return { file, hash: createHash('sha256').update(code).digest('hex').slice(0, 16) }
}

module.exports = { compactIslandScript, finalizeIslandScript }
