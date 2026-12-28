#!/usr/bin/env node
// inspired by https://github.com/vercel/next.js/blob/0355e5f63f87db489f36db8d814958cb4c2b828b/packages/create-next-app/helpers/examples.ts#L71

import chalk from 'chalk'
import Commander from 'commander'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { cwd } from 'node:process'
import { IS_TEST } from './create-thestralui-constants'
import { thestraluiDuckAsciiArt, thestraluiRainbowAsciiArt } from './helpers/asciiArts'
import { cloneStarter } from './helpers/cloneStarter'
import { getProjectName } from './helpers/getProjectName'
import { getTemplateInfo } from './helpers/getTemplateInfo'
import { validateNpmName } from './helpers/validateNpmPackage'
import { packageJson } from './templates'

let projectPath = ''

if (IS_TEST) {
  console.info(`🧐 Running create-thestralui in test mode 🧐`)
}

function exit() {
  process.exit(0)
}

process.on('SIGTERM', exit)
process.on('SIGINT', exit)

const program = new Commander.Command('create-thestralui')
  .version(packageJson.version)
  .arguments('<project-directory>')
  .action((name) => {
    projectPath = name
  })
  .option(`--info`, 'Just shows the setup guide for the starter.')
  .option('-t, --template <template>', 'Choose a starter (remix or expo-next).')
  .option('--skip-install', 'Create the project without installing dependencies.')
  .allowUnknownOption()
  .usage(
    `${chalk.green('<project-directory>')} [options]

Example usage:

${chalk.blueBright('create-thestralui my-app --template remix --skip-install')}`
  )
  .parse(process.argv)

if (process.argv.includes('--version')) {
  console.info(packageJson.version)
  process.exit(0)
}
const info = !!program.info

async function run() {
  try {
    if (info) {
      const template = await getTemplateInfo(program.template)
      if (template?.extraSteps) {
        await template.extraSteps({
          isFullClone: false,
          projectPath: cwd(),
        })
      }
      process.exit(0)
    }

    console.info() // this newline prevents the ascii art from breaking
    console.info(thestraluiRainbowAsciiArt)
    console.info(chalk.bold('Creating thestralui app...'))

    const gitVersionString = Number.parseFloat(
      execFileSync('git', ['--version']).toString().replace(`git version `, '').trim()
    )
    if (gitVersionString < 2.27) {
      console.error(`\n\n ⚠️ ThestralUI can't install: Git version must be >= 2.27\n\n`)
      process.exit(1)
    }

    projectPath ||= await getProjectName(projectPath)

    const template = await getTemplateInfo(program.template)

    // space
    console.info()

    const resolvedProjectPath = path.resolve(process.cwd(), projectPath)
    const projectName = path.basename(resolvedProjectPath)

    const { valid, problems } = validateNpmName(projectName)
    if (!valid) {
      console.error(
        `Could not create a project called ${chalk.red(
          `"${projectName}"`
        )} because of npm naming restrictions:`
      )

      problems!.forEach((p) => console.error(`    ${chalk.red.bold('*')} ${p}`))
      process.exit(1)
    }

    if (fs.existsSync(resolvedProjectPath)) {
      console.info()
      console.info(
        chalk.red('🚨 [thestralui] error'),
        `You tried to make a project called ${chalk.underline(
          chalk.blueBright(projectName)
        )}, but a folder with that name already exists: ${chalk.blueBright(
          resolvedProjectPath
        )}

${chalk.bold(chalk.red(`Please pick a different project name 🥸`))}`
      )
      console.info()
      console.info()
      process.exit(1)
    }
    console.info()
    console.info(
      `Creating a new thestralui app ${chalk.blueBright(resolvedProjectPath)}...`
    )
    try {
      await cloneStarter(template, resolvedProjectPath, projectName)
      process.chdir(resolvedProjectPath)
      const registry = fs.readFileSync(path.join(__dirname, '../npmrc'), 'utf8')
      const starterConfig = fs.existsSync('.npmrc')
        ? fs.readFileSync('.npmrc', 'utf8')
        : ''
      fs.writeFileSync('.npmrc', registry + starterConfig)
      // space
      console.info()
    } catch (e) {
      console.error(
        `[thestralui] Failed to copy example into ${resolvedProjectPath}\n\n`,
        e
      )
      process.exit(1)
    }

    const installHelp =
      'Set NODE_AUTH_TOKEN to a GitHub Packages read token for the private registry, then run `bun install` in the project directory.'
    if (program.skipInstall) {
      console.info(installHelp)
    } else {
      try {
        console.info('Installing packages with ' + template.packageManager)
        execFileSync(template.packageManager, ['install'], {
          cwd: resolvedProjectPath,
          stdio: 'inherit',
        })
      } catch (error) {
        console.error('[thestralui] Installation failed.', installHelp, error)
        process.exit(1)
      }
    }

    await template?.extraSteps?.({
      isFullClone: true,
      projectPath,
    })

    console.info()
    console.info(chalk.gray(thestraluiDuckAsciiArt))
    process.exit(0)
  } catch (error) {
    console.error('An unexpected error occurred:', error)
    process.exit(1)
  }
}

run().catch((error) => {
  console.error('An unexpected error occurred:', error)
  process.exit(1)
})
