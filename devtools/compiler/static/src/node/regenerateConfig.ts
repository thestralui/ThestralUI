import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

import { generateThemes, writeGeneratedThemes } from '@thestralui/generate-themes'
import { stylePropsAll } from '@thestralui/helpers'
import { grammarEntries } from '@thestralui/style-grammar/tooling'
import type { ThestralUIOptions } from '@thestralui/types'
import FS from 'fs-extra'

import { generateConfigMarkdown } from './generateConfigMarkdown'
import { requireThestralUICore } from '../helpers/requireThestralUICore'
import type { ThestralUIPlatform } from '../types'
import type { BundledConfig } from './bundleConfig'
import { getBundledConfig } from './bundleConfig'

/**
 * Sort of a super-set of bundleConfig(), this code needs some refactoring ideally
 */

export async function regenerateConfig(
  thestraluiOptions: ThestralUIOptions,
  configIn?: BundledConfig | null,
  rebuild = false
) {
  const config = configIn ?? (await getBundledConfig(thestraluiOptions, rebuild))
  if (!config) return
  const outputs = getConfigOutputs(thestraluiOptions, config)
  await FS.ensureDir(dirname(outputs[0][0]))
  await Promise.all(
    outputs.map(async ([file, content]) => {
      if (await FS.pathExists(file)) {
        if ((await FS.readFile(file, 'utf8')) === content) return
      }
      await FS.writeFile(file, content)
    })
  )
}

export function regenerateConfigSync(
  thestraluiOptions: ThestralUIOptions,
  config: BundledConfig
) {
  const outputs = getConfigOutputs(thestraluiOptions, config)
  FS.ensureDirSync(dirname(outputs[0][0]))
  for (const [file, content] of outputs) {
    if (FS.existsSync(file) && FS.readFileSync(file, 'utf8') === content) continue
    FS.writeFileSync(file, content)
  }
}

function getConfigOutputs(options: ThestralUIOptions, config: BundledConfig) {
  const out = transformConfig(config, options.platform || 'web')
  const confFile = getConfigFile(options)
  return [
    [confFile, `${JSON.stringify(out, null, 2)}\n`],
    [join(dirname(confFile), 'prompt.md'), generateConfigMarkdown(out)],
  ]
}

export async function generateThestralUIThemes(
  thestraluiOptions: ThestralUIOptions,
  force = false
) {
  if (!thestraluiOptions.themeBuilder) {
    return
  }

  const { input, output } = thestraluiOptions.themeBuilder
  const root = thestraluiOptions.root || process.cwd()
  const thestraluiDir = join(root, '.thestralui')
  const projectRequire = createRequire(join(root, 'package.json'))
  const inPath = resolveRelativePath(input, root, projectRequire)
  const outPath = resolveRelativePath(output, root, projectRequire)
  const generatedOutput = await generateThemes(inPath)

  // because this runs in parallel (its cheap) lets avoid logging a bunch, so check to see if changed:
  const hasChanged =
    force ||
    (await (async () => {
      try {
        if (!generatedOutput) return false
        const next = generatedOutput.generated
        const current = await FS.readFile(outPath, 'utf-8')
        return next !== current
      } catch {
        // ok
      }
      return true
    })())

  if (hasChanged) {
    await writeGeneratedThemes(thestraluiDir, outPath, generatedOutput)
  }

  return hasChanged
}

const getConfigFile = (options: ThestralUIOptions) =>
  join(options.root || process.cwd(), '.thestralui', 'thestralui.config.json')

const resolveRelativePath = (
  inputPath: string,
  root: string,
  projectRequire: NodeRequire
) =>
  inputPath.startsWith('.') ? join(root, inputPath) : projectRequire.resolve(inputPath)

function cloneDeepSafe(x: unknown, excludeKeys: Record<string, boolean> = {}): unknown {
  if (!x) return x
  if (Array.isArray(x)) return x.map((_) => cloneDeepSafe(_))
  if (typeof x === 'function') return `Function`
  if (typeof x !== 'object') return x
  if ('$$typeof' in x) return 'Component'
  // reuse the entry pairs while preserving the snapshot of getter values.
  const entries = Object.entries(x)
  let kept = 0
  for (const entry of entries) {
    if (excludeKeys[entry[0]]) continue
    entry[1] = cloneDeepSafe(entry[1])
    entries[kept++] = entry
  }
  entries.length = kept
  return Object.fromEntries(entries)
}

/**
 * Which token category each style prop draws its values from, emitted so the
 * language server can offer `bg=""` colors and `p=""` spaces instead of every
 * token in the config.
 *
 * Derived from the style-grammar registry rather than restated here: that
 * registry is already the contract the runtime resolver is pinned to
 * (see core-test/tokenCategoryParity.web.test.tsx), so a second table would be
 * a second thing to keep true.
 *
 * A prefix shared by props of different categories (`border` is both
 * borderWidth/space and borderColor/color) is left out rather than guessed at;
 * an unmapped prop offers the whole vocabulary, which is the honest answer.
 */
function buildPropCategories(): Record<string, string> {
  const out: Record<string, string> = {}
  const byPrefix: Record<string, Set<string | undefined>> = {}

  for (const entry of grammarEntries) {
    if (entry.tokenCategory) out[entry.prop] = entry.tokenCategory
    if (entry.prefix) (byPrefix[entry.prefix] ||= new Set()).add(entry.tokenCategory)
  }

  for (const [prefix, categories] of Object.entries(byPrefix)) {
    // `out[prefix]` may already be set when a prop is its own prefix (`gap`,
    // `color`); the registry agrees with itself there, so this is a no-op
    if (categories.size !== 1) continue
    const [only] = categories
    if (only) out[prefix] = only
  }

  return out
}

function transformConfig(config: BundledConfig, platform: ThestralUIPlatform) {
  if (!config) {
    return null
  }

  const { getVariableValue } = requireThestralUICore(platform)

  // ensure we don't mangle anything in the original
  const next = cloneDeepSafe(config, {
    validStyles: true,
  }) as Omit<BundledConfig, 'nameToPaths'> & {
    nameToPaths: Record<string, Set<string> | string[]>
  }

  const { components, nameToPaths, thestraluiConfig } = next
  const { themes, tokens } = thestraluiConfig

  // reduce down to usable, smaller json

  // slim themes
  for (const key in themes) {
    const theme = themes[key]
    for (const tkey in theme) {
      theme[tkey] = getVariableValue(theme[tkey])
    }
  }

  // flatten variables
  for (const key in tokens) {
    const token = { ...tokens[key] }
    for (const tkey in token) {
      token[tkey] = getVariableValue(token[tkey])
    }
  }

  // remove bulky stuff in components
  for (const component of components) {
    for (const _ in component.nameToInfo) {
      // avoid mutating
      const compDefinition = { ...component.nameToInfo[_] }
      component.nameToInfo[_] = compDefinition

      compDefinition.staticConfig = { ...compDefinition.staticConfig }
      delete compDefinition.staticConfig.parentStaticConfig
    }
  }

  // set to array
  next.nameToPaths = {}
  for (const key in nameToPaths) {
    next.nameToPaths[key] = [...nameToPaths[key]]
  }

  // remove stuff we dont need to send
  const { userShorthands, ...cleanedConfig } = next.thestraluiConfig
  for (const key of [
    'fontsParsed',
    'getCSS',
    'tokensParsed',
    'themeConfig',
    'shorthands',
  ]) {
    Reflect.deleteProperty(cleanedConfig, key)
  }

  return {
    components,
    nameToPaths,
    thestraluiConfigMetadata: {
      themeFields: 'values-only',
    },
    thestraluiConfig: {
      ...cleanedConfig,
      // Output userShorthands as shorthands (excludes built-ins)
      shorthands: userShorthands,
      propCategories: buildPropCategories(),
      // every prop that can carry a style value. the shorthand tables alone
      // miss any long-form prop with no shorthand (`gap`, `backgroundColor`),
      // and the language server was silent inside exactly those.
      styleProps: Object.keys(stylePropsAll),
    },
  }
}
