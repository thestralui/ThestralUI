import { spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'

const template = join(import.meta.dirname, '..')

function sweepFixtures(scratch: string) {
  if (!existsSync(scratch)) return
  for (const entry of readdirSync(scratch, { withFileTypes: true })) {
    const match = /^next-turbopack-(?:(\d+)-)?[a-zA-Z0-9]{6}$/.exec(entry.name)
    if (!match || !entry.isDirectory()) continue
    const path = join(scratch, entry.name)
    if (match[1]) {
      // A parallel suite may still be using its copy. Signal zero only checks
      // whether the owner exists, and EPERM is not evidence of a dead owner.
      try {
        process.kill(Number(match[1]), 0)
        continue
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ESRCH') continue
      }
    } else {
      // Copies from before the owner was recorded have no PID to check.
      const stat = statSync(path, { throwIfNoEntry: false })
      if (!stat || Date.now() - stat.mtimeMs < 24 * 60 * 60 * 1000) continue
    }
    rmSync(path, { recursive: true, force: true, maxRetries: 3 })
  }
}

// The CLI compiles in place and Next adds files to the project root. Keep
// the repository layout for the CLI's relative path and dev command.
export function createFixture() {
  sweepFixtures(join(template, '../../../tests/.thestralui'))
  const workspace = createTestWorkspace('next-turbopack-', {
    nodeModules: join(import.meta.dirname, '../../../../node_modules'),
    maxRetries: 3,
  })
  const root = join(workspace.root, 'tests/consumers/next-turbopack')
  const { dispose } = workspace
  try {
    mkdirSync(join(workspace.root, 'devtools'))
    symlinkSync(
      join(template, '../../../devtools/cli'),
      join(workspace.root, 'devtools/cli'),
      'junction'
    )
    for (const input of [
      'app',
      'next.config.js',
      'package.json',
      'public/thestralui.generated.css',
      'src/TestComponent.tsx',
      'src/ThemeButtons.tsx',
      'thestralui.build.ts',
      'thestralui.config.ts',
      'tsconfig.json',
    ]) {
      cpSync(join(template, input), join(root, input), { recursive: true })
    }
    return {
      root,
      temp: workspace.root,
      src: join(root, 'src/TestComponent.tsx'),
      css: join(root, 'src/_TestComponent.css'),
      outputCSS: join(root, 'public/thestralui.generated.css'),
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}

// The browser tests run the same dev command in their own disposable app.
if (import.meta.main) {
  const fixture = createFixture()
  try {
    const server = spawn('bun', ['run', 'dev'], {
      cwd: fixture.root,
      stdio: 'inherit',
      // A stopped dev command can leave its CLI backup in the temp directory.
      env: { ...process.env, TMPDIR: fixture.temp },
    })
    for (const signal of ['SIGINT', 'SIGHUP', 'SIGTERM'] as const) {
      process.once(signal, () => server.kill('SIGTERM'))
    }
    const [code] = await once(server, 'exit')
    process.exitCode = code ?? 1
  } finally {
    fixture.dispose()
  }
}
