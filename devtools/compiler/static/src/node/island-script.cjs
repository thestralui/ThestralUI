const { createHash } = require('node:crypto')
const { readFileSync, writeFileSync } = require('node:fs')
const { compactIslandScript } = require('../adapters/swc.cjs')

async function finalizeIslandScript(file, production) {
  let code = readFileSync(file, 'utf8')
  if (production) {
    code = (await compactIslandScript(code, file)).code
    writeFileSync(file, code)
  }
  return { file, hash: createHash('sha256').update(code).digest('hex').slice(0, 16) }
}

module.exports = { compactIslandScript, finalizeIslandScript }
