import chalk from 'chalk'
import type { ExtraSteps } from './types'

export function starterSteps(message: string, scripts: string[]): ExtraSteps {
  return async ({ isFullClone, projectPath }) => {
    if (isFullClone) {
      const quotedPath = /^[\w./-]+$/.test(projectPath)
        ? projectPath
        : "'" + projectPath.replaceAll("'", "'\\''") + "'"
      console.info(`
  ${chalk.green.bold('Done!')} created a new project under ${projectPath}

visit your project:
  ${chalk.green('cd')} ${quotedPath}
`)
    }
    console.info(
      `\n  ${message}\n${scripts.map((name) => '    ' + chalk.green('bun run ' + name)).join('\n')}\n`
    )
  }
}
