import Static from '@thestralui/compiler'
import type { ThestralUIOptions } from '@thestralui/compiler/config'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { LoaderContext } from 'webpack'
import { cssLoaderPath } from './css'
import { webpackBuild, publishZeroBuildInfo, zeroModuleKey } from './zeroRuntime'

const { getPragmaOptions, isThestralUISpecifier } = Static

export const loader = async function loader(
  this: LoaderContext<ThestralUIOptions>,
  sourceIn: Buffer | string
) {
  this.cacheable(true)
  const callback = this.async()
  const sourcePath = `${this.resourcePath}`

  if (sourcePath.includes('node_modules') || sourcePath.includes('local-icons')) {
    return callback(null, sourceIn)
  }

  const source = sourceIn.toString()

  try {
    const options: ThestralUIOptions = Object.assign(
      { platform: 'web' },
      this.getOptions()
    )

    const { shouldDisable, shouldPrintDebug } = await getPragmaOptions({
      source,
      path: sourcePath,
    })

    if (shouldPrintDebug === 'verbose') {
      console.warn(`\n\n --- Incoming source --- \n\n`)
      console.warn(source)
    }

    if (options.disableExtraction || shouldDisable) {
      if (shouldPrintDebug) {
        console.info(
          options.disableExtraction
            ? 'Disabling extraction via loader options'
            : 'Disabling on file via pragma'
        )
      }
      return callback(null, source)
    }

    const root = options.root || this.rootContext || process.cwd()
    let compilation = this._compilation
    while (compilation?.compiler.parentCompilation) {
      compilation = compilation.compiler.parentCompilation
    }
    const build = webpackBuild(compilation?.params ?? {}, options, root)
    const { zero, island } = build
    const cssPath = `${sourcePath}.${build.index++}.thestralui.css`
    const key = createHash('sha256')
      .update(root)
      .update('\0')
      .update(options.config || 'thestralui.config.ts')
      .update('\0')
      .update(JSON.stringify(options.components || []))
      .digest('hex')
    const webpackResolve = this.getResolve({})
    const project = await Static.loadCompilerProject({
      root,
      target: 'web',
      options,
      generation: key,
      load: build.load,
      missingProjectMessage:
        'Unable to load the ThestralUI project for webpack compilation',
      async resolveComponents(moduleNames) {
        return Promise.all(
          moduleNames.map(async (moduleName) => ({
            moduleName,
            id: await webpackResolve(path.dirname(sourcePath), moduleName),
          }))
        )
      },
    })
    const { projectInfo } = project
    const extracted = await build.frontend.compile({
      id: sourcePath,
      source,
      root,
      target: 'web',
      project,
      resolve: async (specifier, importer) => {
        try {
          return { id: await webpackResolve(path.dirname(importer), specifier) }
        } catch {
          return null
        }
      },
      load: async (id) => {
        try {
          return await readFile(id.split(/[?#]/, 1)[0], 'utf8')
        } catch {
          return null
        }
      },
    })

    // island child compilation: the parent owns the one CSS artifact, so route
    // this module's atomic rules there and inject nothing
    if (zero && island) {
      publishZeroBuildInfo(zero, this, {
        island,
        css: extracted.plan.css,
        bridgeCSS: [],
        bridges: [],
        violations: [],
        erasedExports: [],
      })
      return callback(null, extracted.output.code, extracted.output.map as any)
    }

    if (zero) {
      // Only app-authored modules are zero-transformed. A workspace dependency
      // resolves outside node_modules in this monorepo, and erasing ThestralUI's own
      // re-exports inside its dist would break the package itself.
      const relative = path.relative(root, sourcePath)
      const isAppSource =
        relative !== '' &&
        !relative.startsWith(`..${path.sep}`) &&
        !relative.split(path.sep).includes('node_modules')
      if (!isAppSource) {
        return callback(null, extracted.output.code, extracted.output.map as any)
      }

      const zeroResult = Static.transformZeroModule({
        mode: zero.isEnforcing ? 'enforce' : 'report',
        id: sourcePath,
        root,
        source,
        plan: extracted.plan,
        config: projectInfo.thestraluiConfig!,
        isThestralUISpecifier,
        resolveIslandLoader: (specifier) => {
          const islandId = zero.loaderIds.get(
            zeroModuleKey(path.resolve(path.dirname(sourcePath), specifier))
          )
          return islandId ? { islandId } : null
        },
        resolveIslandModule: (specifier) =>
          zero.islandModuleIds.get(
            zeroModuleKey(path.resolve(path.dirname(sourcePath), specifier))
          ) ?? null,
      })
      publishZeroBuildInfo(zero, this, {
        island: null,
        css: extracted.plan.css,
        bridgeCSS: [...zeroResult.bridgeCSS],
        bridges: [...zeroResult.bridges],
        violations: zeroResult.violations.map((violation) => {
          const { line, column } = Static.offsetToLineColumn(source, violation.span.start)
          return {
            file: path.relative(root, sourcePath),
            line,
            column,
            rule: violation.rule,
            code: violation.code,
            component: violation.component,
            message: violation.message,
          }
        }),
        erasedExports: zeroResult.erased.exports,
      })
      if (zero.isEnforcing) {
        return callback(null, zeroResult.output.code, zeroResult.output.map as any)
      }
    }

    // add import to css
    let code = extracted.output.code
    if (extracted.plan.css) {
      const cssQuery = `cssData=${Buffer.from(extracted.plan.css).toString('base64url')}`
      const remReq = this.remainingRequest
      const importPath = `${cssPath}!=!${cssLoaderPath}?${cssQuery}!${remReq}`
      code = `${code}\n\nrequire(${JSON.stringify(importPath)})`
    }

    callback(null, code, extracted.output.map as any)
  } catch (err) {
    const message = err instanceof Error ? `${err.message}\n${err.stack}` : String(err)

    console.error('ThestralUI Webpack Loader Error:\n', `  ${message}\n`)

    if (message.includes('Cannot create proxy')) {
      console.info(
        'This is usually due to components not loading at build-time. Check for logs just below the line above:'
      )
    }

    callback(err instanceof Error ? err : new Error(message))
  }
}
