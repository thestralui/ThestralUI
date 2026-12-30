import type { ThestralUIOptions, ThestralUIProjectInfo } from '@thestralui/compiler'
import type { CLIResolvedOptions, CLIUserOptions } from '@thestralui/compiler/config'
import chalk from 'chalk'
import { readJSON } from 'fs-extra'
import { getDefaultThestralUIConfigPath } from './options'
import { join } from 'node:path'

export async function getOptions({
  root = process.cwd(),
  tsconfigPath = 'tsconfig.json',
  thestraluiOptions,
  host,
  debug,
  loadThestralUIOptions,
}: Partial<CLIUserOptions> = {}): Promise<CLIResolvedOptions> {
  const dotDir = join(root, '.thestralui')
  let pkgJson = {}
  let config = ''
  try {
    config = await getDefaultThestralUIConfigPath({ cwd: root })
  } catch {
    // Projects without a config can still supply package metadata.
  }

  try {
    pkgJson = await readJSON(join(root, 'package.json'))
  } catch {
    // The package manifest is optional for this lookup.
  }

  const filledOptions = {
    platform: 'native',
    components: ['thestralui'],
    config,
    ...thestraluiOptions,
  } satisfies ThestralUIOptions

  let finalOptions: ThestralUIOptions = filledOptions
  if (loadThestralUIOptions) {
    const {
      loadThestralUIBuildConfigSync,
    } = require('@thestralui/compiler/loadThestralUI')
    finalOptions = loadThestralUIBuildConfigSync(filledOptions)
    if (!finalOptions.config) {
      console.warn(
        chalk.yellow(
          `Warning: no ThestralUI config found in ${root}. Commands that need a config may fail.`
        )
      )
    }
  }

  return {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    root,
    host: host || '127.0.0.1',
    pkgJson,
    debug,
    tsconfigPath,
    thestraluiOptions: finalOptions,
    paths: {
      root,
      dotDir,
      conf: join(dotDir, 'thestralui.config.json'),
      types: join(dotDir, 'types.json'),
    },
  }
}

export const loadThestralUI = async (
  opts: Partial<ThestralUIOptions>
): Promise<ThestralUIProjectInfo | null> => {
  const {
    loadThestralUI: loadThestralUIStatic,
  } = require('@thestralui/compiler/loadThestralUI')
  const loaded = await loadThestralUIStatic({
    components: ['thestralui'],
    ...opts,
    config: opts.config ?? (await getDefaultThestralUIConfigPath()),
  })
  return loaded
}
