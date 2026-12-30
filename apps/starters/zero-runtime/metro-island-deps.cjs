const { parseSync } = require('@babel/core')
const { build } = require('esbuild')
const { mkdirSync, writeFileSync } = require('node:fs')
const path = require('node:path')

// Metro keeps every export of each package barrel. Find the bindings the
// island actually imports, then link those dependencies together as ESM.
// Metro still transforms the app, collects its CSS and supplies React.
module.exports = async function islandDependencies(island) {
  const root = path.join(__dirname, '.thestralui/zero')
  const source = await build({
    entryPoints: [path.join(root, island + '.entry.js')],
    bundle: true,
    packages: 'external',
    format: 'esm',
    jsx: 'automatic',
    write: false,
  })
  const { program } = parseSync(source.outputFiles[0].text, {
    babelrc: false,
    configFile: false,
  })
  const entries = new Map()
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    const specifier = statement.source.value
    if (!/^@?thestralui(?:\/|$)/.test(specifier)) continue
    if (!entries.has(specifier)) entries.set(specifier, new Set())
    const names = entries.get(specifier)
    for (const binding of statement.specifiers) {
      if (binding.type !== 'ImportSpecifier') {
        throw Error('Expected a named island import from ' + specifier)
      }
      names.add(binding.imported.name)
    }
  }
  // One linked graph lets Metro minify the dependency bindings together.
  // Re-export through one facade per source to keep same-named imports distinct.
  const outdir = path.join(root, 'metro-dependencies', island)
  mkdirSync(outdir, { recursive: true })
  const modules = new Map()
  const bindings = []
  for (const [specifier, names] of entries) {
    const aliases = []
    for (const name of names) {
      const id = 'v' + bindings.length
      bindings.push(`export { ${name} as ${id} } from ${JSON.stringify(specifier)}`)
      aliases.push(`${id} as ${name}`)
    }
    const facade = path.join(outdir, specifier.replaceAll('/', '-') + '.js')
    writeFileSync(facade, `export { ${aliases.join(', ')} } from './shared.js'\n`)
    modules.set(specifier, facade)
  }
  await build({
    stdin: { contents: bindings.join('\n'), resolveDir: __dirname },
    outfile: path.join(outdir, 'shared.js'),
    bundle: true,
    minify: true,
    format: 'esm',
    external: ['react', 'react-dom'],
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.THESTRALUI_TARGET': '"web"',
      'process.env.THESTRALUI_RUNTIME': '"island"',
      'process.env.THESTRALUI_DID_OUTPUT_CSS': '"1"',
    },
  })
  return (context, name, platform) => {
    const filePath = modules.get(name)
    return filePath
      ? { type: 'sourceFile', filePath }
      : context.resolveRequest(context, name, platform)
  }
}
