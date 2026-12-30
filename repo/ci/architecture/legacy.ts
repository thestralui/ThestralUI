import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import retired from './retired.json'

const removed = new Set(retired)
const references = /@thestralui\/([\w-]+(?:\.[\w-]+)*)(?:\/([\w-]+(?:\.[\w-]+)*))?/g
const ringImport =
  /(?:\b(?:from|module|import|require(?:\.resolve)?)\s*\(?\s*['"`])@thestralui\/(core|web|native|ui)(?=['"`])/g

// The CLI needs its historical inputs to migrate existing applications.
function historical(path: string) {
  return (
    path === 'docs/reference/guides/migrating-packages.mdx' ||
    /^devtools\/cli\/(?:tests|src|types|dist(?:\/esm)?)\/package-migration\//.test(path)
  )
}

export function legacyReferences(text: string): string[] {
  const found = new Set<string>()
  // Registry JSON and source snippets can contain escaped imports or regex aliases.
  const source = text.replace(/\\+([/"'`])/g, '$1')
  for (const [spec, name, subpath] of source.matchAll(references)) {
    if (removed.has(name)) found.add('@thestralui/' + name)
    else if (subpath && removed.has(name + '/' + subpath)) found.add(spec)
  }
  for (const [, ring] of source.matchAll(ringImport)) found.add('@thestralui/' + ring)
  for (const [specifier, route] of source.matchAll(/(?<![\w@/-])thestralui\/([\w-]+)/g)) {
    if (route === 'native-test') found.add(specifier)
  }
  return [...found]
}

// Unlike the ring ratchet, no existing count may excuse a legacy import. Cover
// templates, docs, config, all tracked generated files, and built library outputs.
export function checkLegacyReferences(root: string, paths: string[]): string[] {
  const errors: string[] = []
  const files = new Set(paths)
  for (const path of paths) {
    if (!/^(?:packages|devtools)\/.*\/package\.json$/.test(path)) continue
    // Compiler-only entry points are emitted beside declarations in types/.
    for (const folder of ['dist', 'types']) {
      const output = path.slice(0, -'package.json'.length) + folder
      if (!existsSync(join(root, output))) continue
      for (const name of readdirSync(join(root, output), {
        recursive: true,
        encoding: 'utf8',
      })) {
        if (/\.(?:[cm]?[jt]sx?|css|json|map)$/.test(name)) files.add(output + '/' + name)
      }
    }
  }
  for (const path of files) {
    if (historical(path)) continue
    const absolute = join(root, path)
    if (!lstatSync(absolute).isFile()) continue
    const bytes = readFileSync(absolute)
    if (bytes.includes(0) || !bytes.includes('thestralui')) continue
    for (const specifier of legacyReferences(bytes.toString('utf8'))) {
      errors.push(path + ' | retired reference | ' + specifier)
    }
  }
  return errors
}
