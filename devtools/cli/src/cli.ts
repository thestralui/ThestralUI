import arg from 'arg'
import chalk from 'chalk'

import { getOptions } from './utils'

const COMMAND_MAP = {
  check: {
    description: `Checks flat style values, inconsistent versions, duplicate installs, lockfile issues, and missing config.`,
    shorthands: [],
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--verbose': Boolean,
      '--styles-only': Boolean,
      '--deps-only': Boolean,
      '--strict': Boolean,
    },
    async run() {
      const flags = arg(this.flags)
      const options = await getOptions({
        debug: flags['--debug'] ? (flags['--verbose'] ? 'verbose' : true) : false,
        loadThestralUIOptions: flags['--strict'] && !flags['--deps-only'],
      })
      if (!flags['--styles-only']) {
        const { checkDeps } = require('@thestralui/compiler/checkDeps')
        await checkDeps(options.paths.root)
      }
      if (flags['--deps-only']) return
      if (flags['--strict']) {
        if (!options.thestraluiOptions.config) {
          throw new Error('Strict style checking requires a ThestralUI config.')
        }
        const { loadThestralUI } = require('@thestralui/compiler/loadThestralUI')
        process.env.THESTRALUI_KEEP_THEMES = '1'
        const loaded = await loadThestralUI(
          { ...options.thestraluiOptions, platform: 'web' },
          true
        )
        if (!loaded?.thestraluiConfig) {
          throw new Error(
            'Unable to load the ThestralUI config for strict style checking.'
          )
        }
      }
      const { checkStyleFiles, formatCheckResults, MissingConfigArtifactError } =
        require('@thestralui/language-service/check') as any
      try {
        const result = checkStyleFiles({
          root: options.paths.root,
          configPath: options.paths.conf,
          strict: flags['--strict'],
        })
        console.info(formatCheckResults(result))
        if (result.diagnosticCount > 0) process.exitCode = 1
      } catch (error: any) {
        if (error instanceof MissingConfigArtifactError && !flags['--strict']) {
          console.warn(chalk.yellow(`skipping flat value check: ${error.message}`))
          return
        }
        throw error
      }
    },
  },

  generate: {
    description: `Builds your entire thestralui configuration and outputs any CSS.`,
    shorthands: [],
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--verbose': Boolean,
    },
    async run() {
      const flags = arg(this.flags)
      const options = await getOptions({
        debug: flags['--debug'] ? (flags['--verbose'] ? 'verbose' : true) : false,
        loadThestralUIOptions: true,
      })
      const { loadThestralUI } = require('@thestralui/compiler/loadThestralUI')
      process.env.THESTRALUI_KEEP_THEMES = '1'
      await loadThestralUI({ ...options.thestraluiOptions, platform: 'web' }, true)
    },
  },

  'generate-css': {
    shorthands: [],
    description: `Generate the thestralui.generated.css file from your config`,
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--verbose': Boolean,
      '--output': String,
    },
    async run() {
      const flags = arg(this.flags)
      const options = await getOptions({
        debug: flags['--debug'] ? (flags['--verbose'] ? 'verbose' : true) : false,
        loadThestralUIOptions: true,
      })

      const outputPath =
        flags['--output'] ||
        options.thestraluiOptions.outputCSS ||
        './thestralui.generated.css'

      const { loadThestralUI } = require('@thestralui/compiler/loadThestralUI')
      process.env.THESTRALUI_KEEP_THEMES = '1'
      await loadThestralUI({
        ...options.thestraluiOptions,
        outputCSS: outputPath,
        platform: 'web',
      })

      console.info(`Generated CSS to ${outputPath}`)
    },
  },

  'generate-themes': {
    shorthands: [],
    description: `Use to pre-build your themes`,
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--verbose': Boolean,
    },
    async run() {
      const { _, ...flags } = arg(this.flags)
      const options = await getOptions({
        debug: flags['--debug'] ? (flags['--verbose'] ? 'verbose' : true) : false,
      })
      const [, inPath, outPath] = _
      if (!inPath || !outPath) {
        throw new Error(
          `Must supply both input and output paths, missing one (inPath: ${inPath}, outPath: ${outPath})`
        )
      }

      const {
        generateThemes,
        writeGeneratedThemes,
      } = require('@thestralui/compiler/generate-themes')

      try {
        const generated = await generateThemes(inPath)

        if (generated) {
          await writeGeneratedThemes(options.paths.dotDir, outPath, generated)
          console.info(`Successfully generated themes to ${outPath}`)
        } else {
          process.exit(1)
        }
      } catch (err) {
        console.error(`Error generating themes: ${err}`)
        return
      }
    },
  },

  icons: {
    shorthands: [],
    description: `Generate themed SVG icon components from Lucide, Heroicons, Phosphor, or a folder of svgs.`,
    usage: `$ thestralui icons add Search ChevronDown
$ thestralui icons add Copy --from phosphor --weight bold
$ thestralui icons add Clipboard --from heroicons --variant solid
$ thestralui icons add Logo --from ./assets/icons --out src/icons
$ thestralui icons add Search=magnifying-glass --from phosphor`,
    flags: {
      '--help': Boolean,
      '--from': String,
      '--weight': String,
      '--variant': String,
      '--out': String,
    },
    async run() {
      const { _, ...flags } = arg(this.flags)
      const [, subcommand, ...names] = _
      if (subcommand !== 'add') {
        throw new Error('usage: thestralui icons add <Name...> [--from] [--out]')
      }
      const { addIcons } = require('./icons')
      await addIcons({
        names,
        from: flags['--from'],
        weight: flags['--weight'],
        variant: flags['--variant'],
        out: flags['--out'],
      })
    },
  },

  build: {
    shorthands: ['b'],
    description: `Use to pre-build a ThestralUI component directory. Use -- to run a command after optimization, then auto-restore files.`,
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--verbose': Boolean,
      '--dry-run': Boolean,
      '--target': String,
      '--include': String,
      '--exclude': String,
      '--output': String,
      '--output-around': Boolean,
      '--css-out': String,
      '--expect-optimizations': Number,
    },
    async run() {
      // Find -- separator in process.argv
      const argvSeparatorIdx = process.argv.indexOf('--')
      let runCommand: string[] | undefined

      if (argvSeparatorIdx !== -1) {
        // Everything after -- is the command to run
        runCommand = process.argv.slice(argvSeparatorIdx + 1)
        // Parse only args before --
        const argsBeforeSeparator = process.argv.slice(0, argvSeparatorIdx)
        process.argv = argsBeforeSeparator
      }

      const { _, ...flags } = arg(this.flags)
      const [, dir] = _

      const dryRun = flags['--dry-run'] || false
      const debug = flags['--debug']
        ? flags['--verbose']
          ? ('verbose' as const)
          : true
        : false

      const { build } = require('./build.cjs')
      const options = await getOptions({
        debug,
      })
      await build({
        ...options,
        dir,
        include: flags['--include'],
        target: (flags['--target'] as 'web' | 'native' | 'both' | undefined) || 'both',
        exclude: flags['--exclude'],
        output: flags['--output'],
        outputAround: flags['--output-around'],
        cssOut: flags['--css-out'],
        expectOptimizations: flags['--expect-optimizations'],
        runCommand,
        dryRun,
      })
    },
  },

  upgrade: {
    shorthands: ['up'],
    description: `Upgrade all thestralui packages in your workspace to the latest version`,
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--from': String,
      '--to': String,
      '--changelog-only': Boolean,
      '--dry-run': Boolean,
    },
    async run() {
      const flags = arg(this.flags)
      const { upgrade } = require('./upgrade')
      await upgrade({
        from: flags['--from'],
        to: flags['--to'],
        changelogOnly: flags['--changelog-only'],
        dryRun: flags['--dry-run'],
        debug: flags['--debug'],
      })
    },
  },

  setup: {
    shorthands: [],
    description: `Print an AI-agent prompt for adding ThestralUI to a project for the first time`,
    usage: `$ thestralui setup`,
    flags: {
      '--help': Boolean,
    },
    async run() {
      const { printSetupPrompt } = require('./setup-prompt')
      printSetupPrompt()
    },
  },

  migrate: {
    shorthands: [],
    description: `Print an AI-agent prompt for migrating a ThestralUI app to v3`,
    usage: `$ thestralui migrate --from v2
$ thestralui migrate --from v1`,
    flags: {
      '--help': Boolean,
      '--from': String,
    },
    async run() {
      const { _, ...flags } = arg(this.flags)
      const [, fromArg] = _
      const { printMigrationPrompt } = require('./migrate')

      printMigrationPrompt({
        from: flags['--from'] || fromArg,
      })
    },
  },

  'migrate-packages': {
    shorthands: [],
    description: 'Migrate package dependencies and imports. Preview changes by default.',
    usage: '$ thestralui migrate-packages [directory] [--write] [--private]',
    flags: { '--help': Boolean, '--write': Boolean, '--private': Boolean },
    async run() {
      const { _, ...flags } = arg(this.flags)
      if (_.length > 2) throw Error('Supply a single project directory.')
      const { migratePackages } = require('./package-migration/index')
      migratePackages(_[1] ?? process.cwd(), {
        write: flags['--write'],
        privateUI: flags['--private'],
      })
    },
  },

  'codemod-flat-values': {
    shorthands: [],
    description: 'Convert ThestralUI style syntax to flat property values.',
    usage: '$ thestralui codemod-flat-values [options] <files or directories...>',
    flags: {
      '--help': Boolean,
      '--write': Boolean,
      '--line-height-only': Boolean,
      '--source-semantics': String,
      '--report': String,
      '--json': String,
    },
    async run() {
      const { runFlatValues } = require('./codemod-flat-values/index')
      runFlatValues(process.argv.slice(3))
    },
  },

  'to-tailwind': {
    shorthands: [],
    description: `Convert ThestralUI JSX props in files or globs to Tailwind className syntax`,
    flags: {
      '--help': Boolean,
      '--write': Boolean,
      // path to the app's thestralui config so token/media/shorthand resolution uses the app's
      // ACTUAL scales, not the bundled default fallback.
      '--config': String,
      // acknowledge use of the bundled default scales (required for --write without --config).
      '--use-default-config': Boolean,
      // opt in to DOM renaming (View→div). default: preserve ThestralUI components (RN-safe).
      '--rename-dom': Boolean,
    },
    async run() {
      const { _, ...flags } = arg(this.flags)
      const { toTailwind } = require('./to-tailwind')
      const [, ...patterns] = _

      await toTailwind({
        patterns,
        write: flags['--write'],
        configPath: flags['--config'],
        useDefaultConfig: flags['--use-default-config'],
        renameDom: flags['--rename-dom'],
      })
    },
  },

  'generate-prompt': {
    shorthands: [],
    description: `Generate an LLM-friendly markdown file from your ThestralUI config`,
    flags: {
      '--help': Boolean,
      '--debug': Boolean,
      '--output': String,
    },
    async run() {
      const flags = arg(this.flags)
      const { generatePrompt } = require('./generate-prompt')
      const options = await getOptions({
        debug: flags['--debug'] ? true : false,
        loadThestralUIOptions: true,
      })
      await generatePrompt({
        ...options,
        output: flags['--output'],
      })
    },
  },

  'preview-theme': {
    shorthands: ['preview'],
    description: `Preview a theme configuration in the browser on github.com/roopism/thestralUI`,
    usage: `$ thestralui preview-theme ./theme.json
$ thestralui preview-theme --theme '{"palettes": ...}'
$ thestralui preview-theme ./theme.json --print`,
    flags: {
      '--help': Boolean,
      '--theme': String,
      '--url': String,
      '--print': Boolean,
    },
    async run() {
      const { _, ...flags } = arg(this.flags)
      const [, themeArg] = _
      const { previewTheme } = require('./preview-theme')
      await previewTheme({
        theme: flags['--theme'],
        themeArg,
        url: flags['--url'],
        print: flags['--print'],
      })
    },
  },
}

type CommandDefinitions = typeof COMMAND_MAP
type CommandKey = keyof typeof COMMAND_MAP
type CommandDefinition = CommandDefinitions[CommandKey]

const commandEntries = Object.keys(COMMAND_MAP).flatMap((command) => {
  const definition = COMMAND_MAP[command as CommandKey]
  const entries = [command, ...definition.shorthands].map((cmd) => {
    return [cmd, definition] as const
  })
  return entries
})

const commands: Record<string, CommandDefinition> = Object.fromEntries(commandEntries)

const {
  _: [command],
  ...flags
} = arg(
  {
    '--help': Boolean,
    '--version': Boolean,
  },
  {
    permissive: true,
  }
)

if (flags['--version']) {
  console.info(require('../package.json').version)
  process.exit(0)
}

if (!command && flags['--help']) {
  console.info(`$ thestralui

commands:

${Object.keys(COMMAND_MAP)
  .map((key) => {
    return `  ${key}`
  })
  .join('\n')}`)
  process.exit(0)
}

if (!(command in commands)) {
  console.error()
  console.warn(chalk.yellow(`Not a valid command: ${command}`))
  process.exit(1)
}

const definition = commands[command]

main()

async function main() {
  if (flags['--help']) {
    console.info(`\n$ thestralui ${command}: ${definition.description}\n`)
    if ('usage' in definition && definition.usage) {
      console.info(`Usage:\n${definition.usage}\n`)
    }
    console.info(
      `Flags:\n${Object.entries(definition.flags)
        .map(([k, v]) => `  ${k} (${v.name})`)
        .join('\n')}`
    )
    process.exit(0)
  }

  const { _, ...cmdFlags } = arg(definition.flags)

  // help for any command
  if (cmdFlags['--help']) {
    console.info(`$ thestralui ${_}

    Flags: ${JSON.stringify(cmdFlags, null, 2)}

`)
    process.exit(0)
  }

  try {
    await definition.run()
  } catch (err: any) {
    console.error(`Error running command: ${err.message}`)
    process.exit(1) // a thrown command error must be a NON-ZERO exit (safety: --write aborts)
  }

  // `check` sets exitCode when it finds problems; a literal 0 would erase it
  process.exit(process.exitCode ?? 0)
}
