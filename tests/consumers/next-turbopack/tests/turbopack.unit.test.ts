import { execSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createFixture } from './fixture'

const THESTRALUI = 'node ../../../code/core/cli/dist/index.cjs'
const ORIGINAL_CONTENT = readFileSync(
  join(__dirname, '../src/TestComponent.tsx'),
  'utf-8'
)
let fixture: ReturnType<typeof createFixture>

function reset() {
  writeFileSync(fixture.src, ORIGINAL_CONTENT)
  if (existsSync(fixture.css)) unlinkSync(fixture.css)
}

describe('Turbopack + ThestralUI CLI optimization', () => {
  beforeEach(() => {
    fixture = createFixture()
    return fixture.dispose
  })

  it('CLI optimization flattens Text to span with className', () => {
    execSync(`${THESTRALUI} build --target web ./src/TestComponent.tsx`, {
      cwd: fixture.root,
      stdio: 'pipe',
    })

    const optimized = readFileSync(fixture.src, 'utf-8')

    // CSS import at top
    expect(optimized.split('\n')[0]).toBe('import "./_TestComponent.css"')

    // static text is flattened with the shared compiler's direct class string.
    expect(optimized).toContain('<span className="')
    expect(optimized).not.toContain('_cn')

    // ThestralUI press events retain the runtime component so onPress is mapped
    // to the correct platform event rather than leaking onto a DOM element.
    expect(optimized).toContain('<Button onPress=')

    // Original <Text ...> JSX should be replaced
    expect(optimized).not.toMatch(/<Text color=/)
  }, 30000)

  it('CLI generates atomic CSS file', () => {
    execSync(`${THESTRALUI} build --target web ./src/TestComponent.tsx`, {
      cwd: fixture.root,
      stdio: 'pipe',
    })

    expect(existsSync(fixture.css)).toBe(true)
    const css = readFileSync(fixture.css, 'utf-8')

    // Atomic class rules
    expect(css).toMatch(/\._[\w-]+\s*\{/)

    // Contains expected style properties
    expect(css).toContain('color:')
    expect(css).toContain('font-size:')
    expect(css).toContain('font-weight:')
  }, 30000)

  it('prod build optimizes for Turbopack and restores source', () => {
    const outputCSSBefore = readFileSync(fixture.outputCSS, 'utf-8')
    const result = execSync(`bun run build:turbopack`, {
      cwd: fixture.root,
      encoding: 'utf-8',
      stdio: 'pipe',
    })
    expect(result).toContain('Generating static pages')
    expect(readFileSync(fixture.src, 'utf-8')).toBe(ORIGINAL_CONTENT)
    expect(readFileSync(fixture.outputCSS, 'utf-8')).toBe(outputCSSBefore)
    expect(existsSync(fixture.css)).toBe(false)
  }, 120000)

  it('restores source when the wrapped command fails', () => {
    const outputCSSBefore = readFileSync(fixture.outputCSS, 'utf-8')
    expect(() =>
      execSync(
        `${THESTRALUI} build --target web ./src/TestComponent.tsx -- sh -c false`,
        {
          cwd: fixture.root,
          stdio: 'pipe',
        }
      )
    ).toThrow()
    expect(readFileSync(fixture.src, 'utf-8')).toBe(ORIGINAL_CONTENT)
    expect(readFileSync(fixture.outputCSS, 'utf-8')).toBe(outputCSSBefore)
    expect(existsSync(fixture.css)).toBe(false)
  }, 30000)

  it('restores source when compiler acceptance fails before the command', () => {
    const outputCSSBefore = readFileSync(fixture.outputCSS, 'utf-8')
    expect(() =>
      execSync(
        `${THESTRALUI} build --target web --expect-optimizations 999 ./src/TestComponent.tsx -- sh -c true`,
        { cwd: fixture.root, stdio: 'pipe' }
      )
    ).toThrow()
    expect(readFileSync(fixture.src, 'utf-8')).toBe(ORIGINAL_CONTENT)
    expect(readFileSync(fixture.outputCSS, 'utf-8')).toBe(outputCSSBefore)
    expect(existsSync(fixture.css)).toBe(false)
  }, 30000)

  it('restores source before exiting on a termination signal', async () => {
    const outputCSSBefore = readFileSync(fixture.outputCSS, 'utf-8')
    const child = spawn(
      'node',
      [
        '../../../code/core/cli/dist/index.cjs',
        'build',
        '--target',
        'web',
        './src/TestComponent.tsx',
        '--',
        'sleep',
        '30',
      ],
      { cwd: fixture.root, stdio: ['ignore', 'pipe', 'pipe'] }
    )
    await new Promise<void>((resolveRunning, rejectRunning) => {
      let output = ''
      const onData = (chunk: Buffer) => {
        output += chunk.toString()
        if (output.includes('Running:')) resolveRunning()
      }
      child.stdout.on('data', onData)
      child.stderr.on('data', onData)
      child.once('error', rejectRunning)
      child.once('exit', (code, signal) => {
        rejectRunning(
          new Error(`CLI exited before the wrapped command ran: ${code ?? signal}`)
        )
      })
    })

    const exit = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(
      (resolveExit) => {
        child.once('exit', (code, signal) => resolveExit({ code, signal }))
      }
    )
    child.kill('SIGTERM')
    const status = await exit

    expect(status.signal === 'SIGTERM' || status.code === 143).toBe(true)
    expect(readFileSync(fixture.src, 'utf-8')).toBe(ORIGINAL_CONTENT)
    expect(readFileSync(fixture.outputCSS, 'utf-8')).toBe(outputCSSBefore)
    expect(existsSync(fixture.css)).toBe(false)
  }, 30000)

  it('reset properly restores original file', () => {
    // Optimize
    execSync(`${THESTRALUI} build --target web ./src/TestComponent.tsx`, {
      cwd: fixture.root,
      stdio: 'pipe',
    })
    expect(existsSync(fixture.css)).toBe(true)
    expect(readFileSync(fixture.src, 'utf-8')).toContain('.css')

    // Reset
    reset()

    // Verify clean state
    expect(existsSync(fixture.css)).toBe(false)
    expect(readFileSync(fixture.src, 'utf-8')).toBe(ORIGINAL_CONTENT)
  }, 30000)
})
