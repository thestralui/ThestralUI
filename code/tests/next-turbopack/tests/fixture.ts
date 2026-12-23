import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const template = join(import.meta.dirname, '..')

// The CLI compiles in place and Next can add files to the project root.
// Keep copies at the same depth as the template so its relative CLI paths work.
export function createFixture() {
  const scratch = join(template, '../../.thestralui')
  mkdirSync(scratch, { recursive: true })
  const root = mkdtempSync(join(scratch, 'next-turbopack-'))
  const dispose = () => rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  try {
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
    const server = spawn('bun', ['run', 'dev'], { cwd: fixture.root, stdio: 'inherit' })
    process.once('SIGTERM', () => server.kill('SIGTERM'))
    const [code] = await once(server, 'exit')
    process.exitCode = code ?? 1
  } finally {
    fixture.dispose()
  }
}
