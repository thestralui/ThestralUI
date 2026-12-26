import { execSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import chalk from 'chalk'
import { pascalCase } from 'change-case'
import { copy, ensureDir, readFileSync } from 'fs-extra'
import { marked } from 'marked'
import TerminalRenderer from 'marked-terminal'
import prompts from 'prompts'

marked.setOptions({
  renderer: new TerminalRenderer(),
})

const home = homedir()
const thestraluiDir = path.join(home, '.thestralui')

const generatedPackageTypes = ['font', 'icon'] as const
export const installGeneratedPackage = async (type: string, packagesPath?: string) => {
  packagesPath = packagesPath || path.join(process.cwd(), 'packages')
  if (!generatedPackageTypes.includes(type as (typeof generatedPackageTypes)[number])) {
    throw new Error(
      `${
        type ? `Type "${type}" is Not supported.` : `No type provided.`
      } Supported types: ${generatedPackageTypes.join(', ')}`
    )
  }
  const repoName = type === 'font' ? 'thestralui-google-fonts' : 'thestralui-iconify'
  console.info(`Setting up ${chalk.blueBright(thestraluiDir)}...`)

  await ensureDir(thestraluiDir)
  const tempDir = path.join(thestraluiDir, repoName)
  if (existsSync(tempDir)) {
    rmSync(tempDir, { recursive: true })
  }
  try {
    process.chdir(thestraluiDir)
    try {
      console.info('Attempting to clone with SSH')
      execSync(
        `git clone -n --depth=1  --branch generated --filter=tree:0 git@github.com:thestralui/${repoName}.git`
      )
    } catch {
      console.info('SSH failed - Attempting to c  lone with HTTPS')
      execSync(
        `git clone -n --depth=1 --branch generated --filter=tree:0 https://github.com/thestralui/${repoName}`
      )
    }

    process.chdir(tempDir)
    execSync([`git sparse-checkout set --no-cone meta`, `git checkout`].join(' && '))
  } catch (error) {
    if (error instanceof Error) {
      if ((error as any)?.stderr.includes('Repository not found')) {
        console.info(
          chalk.yellow(
            `You don't have access to ThestralUI ${
              type === 'font' ? 'fonts' : 'icons'
            }. Check 🥡 ThestralUI Takeout (https://github.com/roopism/thestralUI) for more info.`
          )
        )
        const { default: open } = await import('open')
        await open('https://github.com/roopism/thestralUI')
        process.exit(0)
      }
      throw error
    }
  }

  const meta = JSON.parse(
    await readFile(path.join(thestraluiDir, repoName, `meta`, `data.json`)).then((r) =>
      r.toString()
    )
  )

  console.info(
    chalk.gray(
      `Use ⇧/⇩ to navigate. Use tab to cycle the result. Use Page Up/Page Down (on Mac: fn + ⇧ / ⇩) to change page. Hit enter to select the highlighted item below the prompt.`
    )
  )
  const result = await prompts({
    name: 'packageName',
    type: 'autocomplete',
    message:
      type === 'icon'
        ? `Pick an icon pack:`
        : type === 'font'
          ? `Pick a font:`
          : `Pick one:`,
    choices: Object.entries<any>(meta).map(([slug, data]) => ({
      title:
        type === 'font'
          ? `${slug}: ${data.weights.length} weights, ${data.styles.length} styles, ${
              data.subsets.length
            } subsets (https://fonts.google.com/specimen/${pascalCase(slug)})`
          : `${data.name}: ${data.total} icons, ${data.license.title} license (${data.author.url})`,
      value: slug,
    })),
  })

  const packageName = `${type}-${result.packageName}`
  const packageDir = path.join(tempDir, 'packages', packageName)
  process.chdir(tempDir)
  execSync(
    [`git sparse-checkout set --no-cone packages/${packageName}`, `git checkout`].join(
      ' && '
    )
  )
  const finalDir = path.join(packagesPath, packageName)
  await ensureDir(packagesPath)
  await copy(packageDir, finalDir)

  console.info()
  console.info(chalk.green(`Created the package under ${finalDir}`))
  console.info()

  const readmePath = path.join(finalDir, 'README.md')
  if (existsSync(readmePath)) {
    console.info(marked.parse(readFileSync(readmePath).toString()))
  }
}
