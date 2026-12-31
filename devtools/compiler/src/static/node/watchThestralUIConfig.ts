import type { ThestralUIOptions } from '../../config'
import { createRequire } from 'node:module'
import { esbuildWatchFiles, generateThemesAndLog, getOptions } from './loadThestralUI'
import { regenerateConfig } from './regenerateConfig'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

export async function watchThestralUIConfig(thestraluiOptions: ThestralUIOptions) {
  // when the compiler is disabled there's nothing to regenerate, so don't boot
  // a persistent esbuild watch service just to track the config graph. this is
  // the common dev setup (e.g. `disable: NODE_ENV === 'development'`) where the
  // plugin should be a no-op - otherwise every dev server leaks a long-lived
  // esbuild `--service` child watching a config it never compiles.
  if (process.env.NODE_ENV === 'production' || thestraluiOptions.disable) {
    return {
      dispose() {},
    }
  }

  const options = await getOptions({ root: thestraluiOptions.root, thestraluiOptions })

  if (!options.thestraluiOptions.config) {
    throw new Error(`No config`)
  }

  const disposeConfigWatcher = await esbuildWatchFiles(
    options.thestraluiOptions.config,
    async () => {
      await generateThemesAndLog(options.thestraluiOptions)
      await regenerateConfig(options.thestraluiOptions, null, true)
    }
  )

  const themeBuilderInput = options.thestraluiOptions.themeBuilder?.input
  let disposeThemesWatcher: Function | undefined

  try {
    if (themeBuilderInput) {
      let inputPath = themeBuilderInput
      try {
        inputPath = nodeRequire.resolve(themeBuilderInput)
      } catch {
        // ok
      }
      disposeThemesWatcher = await esbuildWatchFiles(inputPath, async () => {
        await generateThemesAndLog(options.thestraluiOptions)
        if (options.thestraluiOptions.outputCSS)
          await regenerateConfig(options.thestraluiOptions, null, true)
      })
    }
  } catch (error) {
    disposeConfigWatcher()
    throw error
  }

  return {
    dispose() {
      disposeConfigWatcher()
      disposeThemesWatcher?.()
    },
  }
}
