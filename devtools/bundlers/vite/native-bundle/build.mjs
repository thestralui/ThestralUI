import { build, context } from 'esbuild'

const config = {
  entryPoints: ['src/index.ts'],
  bundle: false,
  outdir: 'dist',
  platform: 'node',
  format: 'esm',
  target: 'es2020',
}

async function main() {
  try {
    if (process.argv.includes('--watch')) {
      const ctx = await context({
        ...config,
        logLevel: 'info',
      })
      await ctx.watch()
      console.info('Watching for changes...')
    } else {
      await build(config)
      console.info('Build complete')
    }
  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

if (import.meta.main) await main()
