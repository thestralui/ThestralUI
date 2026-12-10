import { createRequire } from 'node:module'
import { isAbsolute, join } from 'node:path'

import Static from '@thestralui/static'
import type { ThestralUIOptions } from '@thestralui/static'

import { defaultMetroCompilerCacheRoot } from './compilerCache'
import { applyMetroZeroRuntime } from './zeroSerializer'
import { createMetroZeroController } from './zeroRuntime'
import { formatMetroCompilerDiagnostic } from './diagnostics'
import { MetroCompilerFrontend } from './frontend'
import { writeMetroCompilerTransformerBridge } from './transformer'
import { composeMetroGetTransformOptions } from './transformOptions'

export type MetroThestralUIOptions = ThestralUIOptions & {
  /** Override the ignored on-disk handoff used by Metro transform workers. */
  compilerCacheRoot?: string
  /**
   * Set by the zero-runtime island bundle request. An island is a second Metro
   * bundle with `THESTRALUI_RUNTIME='island'` and its own entry, so this invocation
   * keeps the component runtime and only contributes its CSS fragment.
   */
  zeroIslandBuild?: string
  /**
   * Directory the zero CSS artifact and island bundles are published from,
   * relative to the project root.
   *
   * @default 'public'
   */
  zeroPublicDir?: string
}

// Use a loose type for metro config to avoid version-specific type incompatibilities
type MetroConfigInput = {
  projectRoot?: string
  resolver?: any
  transformer?: any
  transformerPath?: string
  [key: string]: any
}

const frontends = new WeakMap<object, MetroCompilerFrontend>()
const { loadThestralUIBuildConfigSync } = Static
const requireFromPlugin = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

export function getMetroCompilerFrontend(
  metroConfig: MetroConfigInput
): MetroCompilerFrontend | null {
  return frontends.get(metroConfig) ?? null
}

/**
 * Configure Metro for ThestralUI.
 *
 * This is now a simplified wrapper that just ensures CSS is enabled and
 * loads your ThestralUI config. For CSS generation, use the CLI:
 *
 * 1. Create a `thestralui.build.ts` with `outputCSS` option
 * 2. Run `thestralui generate` before your build
 * 3. Import the generated CSS in your app's layout
 *
 * @example
 * ```js
 * // metro.config.js
 * const { getDefaultConfig } = require('expo/metro-config')
 * const { withThestralUI } = require('@thestralui/metro-plugin')
 *
 * const config = getDefaultConfig(__dirname, { isCSSEnabled: true })
 * module.exports = withThestralUI(config, {
 *   components: ['thestralui'],
 *   config: './thestralui.config.ts',
 * })
 * ```
 */
export function withThestralUI(
  metroConfig: MetroConfigInput,
  optionsIn?: MetroThestralUIOptions
): MetroConfigInput {
  const {
    compilerCacheRoot,
    zeroIslandBuild,
    zeroPublicDir = 'public',
    ...thestraluiOptionsIn
  } = optionsIn || {}

  const options = loadThestralUIBuildConfigSync(thestraluiOptionsIn)

  // Ensure CSS files can be resolved
  metroConfig.resolver = {
    ...(metroConfig.resolver as any),
    sourceExts: [...new Set([...(metroConfig.resolver?.sourceExts || []), 'css'])],
  }

  // Store thestralui options for potential use by other tools
  metroConfig.transformer = {
    ...metroConfig.transformer,
    thestralui: options,
  }

  const zeroProjectRoot = metroConfig.projectRoot ?? process.cwd()
  const zero = createMetroZeroController(
    options,
    zeroProjectRoot,
    zeroIslandBuild ?? null,
    zeroPublicDir
  )

  // `report` runs the analysis through the frontend and changes nothing else,
  // so it never installs the serializer that owns the artifact and the gate.
  if (zero?.isEnforcing) {
    applyMetroZeroRuntime(metroConfig, zero)
    const resolveRequest = metroConfig.resolver.resolveRequest
    metroConfig.resolver.resolveRequest = (
      context: any,
      moduleName: string,
      platform: string
    ) => {
      const resolved = resolveRequest
        ? resolveRequest(context, moduleName, platform)
        : context.resolveRequest(context, moduleName, platform)
      if (
        resolved?.type === 'sourceFile' &&
        /(^|\/)(?:directStyleCSS|getCSSStylesAtomic)\.(?:c?js|mjs)$/.test(
          resolved.filePath
        )
      ) {
        return {
          ...resolved,
          filePath: resolved.filePath.replace(
            /(?:directStyleCSS|getCSSStylesAtomic)(?=\.)/,
            (name: string) => `${name}Compiled`
          ),
        }
      }
      return resolved
    }
  }

  if (!options.disable) {
    // Metro can otherwise reuse transformed JS even after its compiler plans change.
    metroConfig.cacheVersion = `${metroConfig.cacheVersion ?? ''}:${Static.compilerBuildHash}`
    const projectRoot = metroConfig.projectRoot ?? process.cwd()
    const requireFromProject = createRequire(join(projectRoot, 'package.json'))
    // getDefaultConfig sets this to the bare specifier 'metro-babel-transformer',
    // and createRequire needs an absolute path, so resolve either shape here
    const configuredBabelTransformerPath =
      metroConfig.transformer.babelTransformerPath ?? 'metro-babel-transformer'
    const originalBabelTransformerPath = isAbsolute(configuredBabelTransformerPath)
      ? configuredBabelTransformerPath
      : requireFromProject.resolve(configuredBabelTransformerPath)
    const cacheBaseRoot = compilerCacheRoot ?? defaultMetroCompilerCacheRoot(projectRoot)
    const frontend = new MetroCompilerFrontend({
      projectRoot,
      resolver: metroConfig.resolver,
      transformer: metroConfig.transformer,
      thestraluiOptions: options,
      originalBabelTransformerPath,
      cacheRoot: cacheBaseRoot,
      zero,
      reportDiagnostic(diagnostic) {
        console.warn(formatMetroCompilerDiagnostic(diagnostic, projectRoot))
      },
    })
    const transformerFactoryPath = requireFromPlugin.resolve(
      '@thestralui/metro-plugin/transformer'
    )
    metroConfig.transformer.babelTransformerPath = writeMetroCompilerTransformerBridge(
      transformerFactoryPath,
      {
        cacheBaseRoot,
        originalBabelTransformerPath,
        projectRoot,
        // an integration-owned literal, never an ambient shell value
        runtimeLiteral: !zero?.isEnforcing
          ? 'full'
          : zero.islandBuild
            ? 'island'
            : 'zero',
        didOutputCSSLiteral: zero?.isEnforcing ? '1' : undefined,
      }
    )
    const userGetTransformOptions = metroConfig.transformer.getTransformOptions
    metroConfig.transformer.getTransformOptions = composeMetroGetTransformOptions(
      frontend,
      userGetTransformOptions
    )
    frontends.set(metroConfig, frontend)
  }

  return metroConfig
}

export {
  METRO_COMPILER_CACHE_VERSION,
  MetroCompilerCache,
  MetroCompilerCacheError,
  defaultMetroCompilerCacheRoot,
} from './compilerCache'
export type { MetroCompilerDiagnostic } from './diagnostics'
export type {
  MetroCompilerGeneration,
  MetroCompilerScanOptions,
  MetroCompilerUpdate,
} from './frontend'
