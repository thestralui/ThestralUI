import type { ThestralUIOptions, ThestralUIProjectInfo } from '@thestralui/static'
import type { CLIResolvedOptions, CLIUserOptions } from '@thestralui/types'
import chalk from 'chalk'
import fs, { pathExists, readJSON } from 'fs-extra'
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
    config = await getDefaultThestralUIConfigPath()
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
    const { loadThestralUIBuildConfigSync } = require('@thestralui/static/loadThestralUI')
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

export function ensure(condition: boolean, message: string) {
  if (!condition) {
    console.error(chalk.red.bold('Error:'), chalk.yellow(`${message}`))
    process.exit(1)
  }
}

const defaultPaths = ['thestralui.config.ts', join('src', 'thestralui.config.ts')]
let cachedPath = ''

async function getDefaultThestralUIConfigPath() {
  if (cachedPath) return cachedPath
  const existingPaths = await Promise.all(defaultPaths.map((path) => pathExists(path)))
  const existing = existingPaths.findIndex((x) => !!x)
  const found = defaultPaths[existing]
  if (!found) {
    throw new Error(`No found thestralui.config.ts`)
  }
  cachedPath = found
  return found
}

export const loadThestralUI = async (
  opts: Partial<ThestralUIOptions>
): Promise<ThestralUIProjectInfo | null> => {
  const {
    loadThestralUI: loadThestralUIStatic,
  } = require('@thestralui/static/loadThestralUI')
  const loaded = await loadThestralUIStatic({
    components: ['thestralui'],
    ...opts,
    config: opts.config ?? (await getDefaultThestralUIConfigPath()),
  })
  return loaded
}

const disposers = new Set<Function>()

export function registerDispose(cb: () => void) {
  disposers.add(cb)
}

export function disposeAll() {
  disposers.forEach((cb) => cb())
}
