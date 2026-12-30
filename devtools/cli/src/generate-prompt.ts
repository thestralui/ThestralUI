import { generateConfigMarkdown } from '@thestralui/compiler'
import { join } from 'node:path'
import * as FS from 'fs-extra'
import type { CLIResolvedOptions } from '@thestralui/compiler/config'

export interface GeneratePromptOptions extends CLIResolvedOptions {
  output?: string
  styleValueSyntax?: 'string' | 'object' | 'both'
}

export async function generatePrompt(options: GeneratePromptOptions) {
  const { paths, output } = options

  // regenerate the config first
  const { loadThestralUI } = require('@thestralui/compiler/loadThestralUI')
  process.env.THESTRALUI_KEEP_THEMES = '1'
  await loadThestralUI({ ...options.thestraluiOptions, platform: 'web' }, true)

  // read the generated config
  const configPath = join(paths.dotDir, 'thestralui.config.json')

  if (!FS.existsSync(configPath)) {
    throw new Error(
      `Config file not found at ${configPath}. Please run 'thestralui generate' first.`
    )
  }

  const config = await FS.readJSON(configPath)

  // resolve styleValueSyntax: options -> env -> config setting -> interactive prompt if tty / default 'both'
  const configSetting = config.thestraluiConfig?.settings?.styleValueSyntax
  const explicitChoice =
    options.styleValueSyntax ||
    (process.env.THESTRALUI_STYLE_VALUE_SYNTAX as any) ||
    configSetting
  const { resolveStyleValueSyntax } = require('./resolve-style-value-syntax')
  const resolvedSyntax = await resolveStyleValueSyntax(explicitChoice)

  // generate markdown
  const markdown = generateConfigMarkdown(config, { styleValueSyntax: resolvedSyntax })

  // write to file
  const outputPath = output || join(process.cwd(), 'thestralui-prompt.md')
  await FS.writeFile(outputPath, markdown, 'utf-8')

  console.info(`\n  ✓ Generated prompt file at ${outputPath}\n`)
}
