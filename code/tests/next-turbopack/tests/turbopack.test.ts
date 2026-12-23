import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createFixture } from './fixture'

const ORIGINAL_CONTENT = readFileSync(
  join(__dirname, '../src/TestComponent.tsx'),
  'utf-8'
)
let fixture: ReturnType<typeof createFixture>

function reset() {
  writeFileSync(fixture.src, ORIGINAL_CONTENT)
  if (existsSync(fixture.css)) unlinkSync(fixture.css)
}

// Each case spawns a full `npx thestralui build`; vitest's 5s default is shorter than a cold CLI start on a loaded host.
describe('Turbopack + ThestralUI CLI optimization', { timeout: 60_000 }, () => {
  beforeEach(() => {
    fixture = createFixture()
    return fixture.dispose
  })

  it('CLI optimization flattens Text to span with className', () => {
    execSync(`npx thestralui build --target web ./src`, {
      cwd: fixture.root,
      stdio: 'pipe',
    })

    const optimized = readFileSync(fixture.src, 'utf-8')

    // CSS import at top
    expect(optimized.split('\n')[0]).toBe('import "./_TestComponent.css"')

    // Text components flattened to <span> with their static atomic className
    expect(optimized).toContain('<span className="is_Text _c-')

    // Original <Text ...> JSX should be replaced
    expect(optimized).not.toMatch(/<Text color=/)
  })

  it('CLI generates atomic CSS file', () => {
    execSync(`npx thestralui build --target web ./src`, {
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
  })

  it('prod build works after CLI optimization', () => {
    execSync(`npx thestralui build --target web ./src`, {
      cwd: fixture.root,
      stdio: 'pipe',
    })
    const result = execSync(`bun run next-build`, {
      cwd: fixture.root,
      encoding: 'utf-8',
      stdio: 'pipe',
    })
    expect(result).toContain('Generating static pages')
  }, 120000)

  it('reset properly restores original file', () => {
    // Optimize
    execSync(`npx thestralui build --target web ./src`, {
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
  })
})
