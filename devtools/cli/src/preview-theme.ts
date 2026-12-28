import fs from 'node:fs'
import path from 'node:path'
import chalk from 'chalk'

export interface PreviewThemeOptions {
  theme?: string
  themeArg?: string
  url?: string
  print?: boolean
}

export async function previewTheme(options: PreviewThemeOptions) {
  const themeInput = (options.theme || options.themeArg || '').trim()
  let themeData: any = null

  if (themeInput) {
    if (themeInput.startsWith('{') || themeInput.startsWith('[')) {
      try {
        themeData = JSON.parse(themeInput)
      } catch (err: any) {
        throw new Error(`Invalid JSON provided for --theme: ${err.message}`, {
          cause: err,
        })
      }
    } else {
      const filePath = path.resolve(process.cwd(), themeInput)
      if (!fs.existsSync(filePath)) {
        throw new Error(`Theme file not found at: ${filePath}`)
      }
      try {
        const fileContent = fs.readFileSync(filePath, 'utf-8')
        themeData = JSON.parse(fileContent)
      } catch (err: any) {
        throw new Error(`Failed to read theme file ${filePath}: ${err.message}`, {
          cause: err,
        })
      }
    }
  }

  const baseUrl = options.url || 'https://github.com/roopism/thestralUI'
  let targetUrl = baseUrl

  if (themeData) {
    const jsonStr = JSON.stringify(themeData)
    const base64 = Buffer.from(jsonStr).toString('base64')
    targetUrl = `${baseUrl}#theme=${encodeURIComponent(base64)}`
  }

  if (options.print) {
    console.info(targetUrl)
    return
  }

  console.info(chalk.green(`Opening theme preview:`), targetUrl)
  const { default: open } = await import('open')
  await open(targetUrl)
}
