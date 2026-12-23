import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

import { createFixture } from './resetCopy'

let rootDir: string
let appScreenPath: string

function normalizeOutput(value: string) {
  return value.replace(/[ \t]+$/gm, '')
}

describe('Package.json exports support', () => {
  beforeEach(() => {
    const fixture = createFixture()
    rootDir = fixture.root
    appScreenPath = join(rootDir, 'packages/app/features/home/screen.tsx')
    return fixture.dispose
  })

  it('should build app package for both web and native targets', () => {
    // build the features directory
    execSync(`bun thestralui build ./packages/app/features --expect-optimizations 10`, {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: 'pipe',
    })

    // check web optimization
    const webOptimized = normalizeOutput(readFileSync(appScreenPath, 'utf-8'))
    expect(webOptimized).toMatchSnapshot('web-optimized')

    // check css file
    const cssPath = join(rootDir, 'packages/app/features/home/_screen.css')
    expect(existsSync(cssPath)).toBe(true)
    const cssContent = normalizeOutput(readFileSync(cssPath, 'utf-8'))
    expect(cssContent).toMatchSnapshot('web-css')

    // check native optimization
    const nativePath = appScreenPath.replace('.tsx', '.native.tsx')
    expect(existsSync(nativePath)).toBe(true)
    const nativeOptimized = normalizeOutput(readFileSync(nativePath, 'utf-8'))
    expect(nativeOptimized).toMatchSnapshot('native-optimized')
  })

  it('should recognize imports from path-specific exports during optimization', () => {
    // build just screen.tsx
    execSync(
      `bun thestralui build ./packages/app/features/home/screen.tsx --expect-optimizations 10`,
      {
        cwd: rootDir,
        encoding: 'utf-8',
        stdio: 'pipe',
      }
    )

    // check outputs
    const webOptimized = normalizeOutput(readFileSync(appScreenPath, 'utf-8'))
    expect(webOptimized).toMatchSnapshot('web-optimized-single')

    const nativePath = appScreenPath.replace('.tsx', '.native.tsx')
    expect(existsSync(nativePath)).toBe(true)
    const nativeOptimized = normalizeOutput(readFileSync(nativePath, 'utf-8'))
    expect(nativeOptimized).toMatchSnapshot('native-optimized-single')
  })
})
