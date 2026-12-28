import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import inventory from './dependencies.json'
import type { Emit } from './syntax'

const native = Object.entries(inventory.native).flatMap(([ring, names]) =>
  names.map((name) => ({ name, ring }))
)
const imports = /^\s*(?:@\w+\s+)?(?:import\s+|#\s*(?:include|import)\s*["<])([\w./-]+)/gm
const dependencies =
  /(?:\.dependency\s*|apply\s+plugin:\s*|\b(?:api|implementation|compileOnly|runtimeOnly|id)\s*\(?\s*(?:project\(\s*)?)['"]:?(?!com\.android\.library|org\.jetbrains\.kotlin)([\w.:-]+)/g

export function inspectNative(
  root: string,
  pkg: { dir: string },
  ring: string,
  paths: string[],
  emit: Emit
) {
  for (const path of paths) {
    if (
      !path.startsWith(pkg.dir + '/') ||
      !/\.(?:swift|kt|kts|java|h|hh|hpp|cpp|cc|mm|m|gradle|podspec|rb)$/.test(path) ||
      /\/(?:tests?|androidTest|__tests__)\//.test(path)
    )
      continue
    const source = readFileSync(join(root, path), 'utf8')
    const buildFile = /\.(?:gradle(?:\.kts)?|podspec|rb)$/.test(path)
    for (const [, spec] of source.matchAll(buildFile ? dependencies : imports)) {
      const dependency = native.find(
        ({ name }) =>
          spec === name || ['.', ':', '/'].some((sep) => spec.startsWith(name + sep))
      )
      if (!dependency) {
        if (buildFile) emit(path, 'unknown-native-dependency', spec)
        continue
      }
      if (
        dependency.ring !== ring &&
        !(dependency.ring === 'platforms/native' && ring.startsWith('integrations/'))
      )
        emit(path, 'native-dependency', spec)
      if (
        (spec === 'ExpoModulesCore' || spec.startsWith('expo.modules.')) &&
        /\.(swift|kt)$/.test(path) &&
        !/(?:Module|Shell)\.(swift|kt)$/.test(path)
      ) {
        emit(path, 'expo-view-body', spec)
      }
    }
  }
}
