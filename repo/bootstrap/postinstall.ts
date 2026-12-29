import { existsSync, lstatSync, symlinkSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { discoverWorkspaces } from '../build/workspaces'
import { preparePackageSources } from '../build/package-sources'

preparePackageSources()

// check if critical packages are built by looking for dist folder
// using vite-plugin as it's commonly needed and fails loudly if missing
const criticalPackage = join(process.cwd(), 'devtools/bundlers/vite/dist')

if (!existsSync(criticalPackage)) {
  console.info('\n📦 First time setup detected - building packages...\n')
  console.info('This may take a few minutes on first run.\n')

  try {
    execSync('bun run build:js', {
      stdio: 'inherit',
      cwd: process.cwd(),
    })
    console.info('\n✅ Build complete! You can now run `bun run docs:dev`\n')
  } catch {
    console.error('\n❌ Build failed. Try running `bun run build:js` manually.\n')
    process.exit(1)
  }
}

// Bun links workspace executables before postinstall. On a fresh checkout
// the commands built into dist don't exist until the first build above.
for (const { name, manifest } of discoverWorkspaces()) {
  for (const [command, bin] of Object.entries(manifest.bin ?? {})) {
    if (typeof bin !== 'string' || !bin.startsWith('dist/')) continue
    const link = join('node_modules/.bin', command)
    if (!lstatSync(link, { throwIfNoEntry: false })) {
      symlinkSync(join('..', name, bin), link)
    }
  }
}
