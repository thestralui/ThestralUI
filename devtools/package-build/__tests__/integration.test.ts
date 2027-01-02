import { createTestWorkspace } from '../../../repo/ci/lib/test-workspace'
import { execSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  statSync,
  readdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs'
import { aroundAll, describe, it, expect } from 'vitest'
import { join, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'

const repositoryRoot = join(__dirname, '../../..')
const { root: workspace, dispose } = createTestWorkspace('thestralui-build-')
const buildDir = join(workspace, 'devtools/package-build')
const fixtures = join(buildDir, '__tests__/fixtures')
const watchPackagePath = join(fixtures, 'watch-package')
const watchDistPath = join(watchPackagePath, 'dist')
const watchSrcFilePath = join(watchPackagePath, 'src', 'watch.ts')

const simplePackagePath = join(fixtures, 'simple-package')
const simplePackageJsonPath = join(simplePackagePath, 'package.json')
const distPath = join(simplePackagePath, 'dist')
const srcFilePath = join(simplePackagePath, 'src', 'index.ts')
const distCjsFilePath = join(distPath, 'cjs', 'index.cjs')
const watchDistCjsFilePath = join(watchDistPath, 'cjs', 'watch.cjs')
const distEsmFilePath = join(distPath, 'esm', 'index.mjs')
const distTypesFilePath = join(simplePackagePath, 'types', 'index.d.ts')
const downstreamBundlePath = join(simplePackagePath, 'downstream-bundle.cjs')
const temporaryFailureSourcePath = join(simplePackagePath, 'src', 'build-failure.ts')
const temporaryStaleSourcePath = join(simplePackagePath, 'src', 'stale-output.ts')
const jsMainPackagePath = join(fixtures, 'js-main-package')
const jsMainDistPath = join(jsMainPackagePath, 'dist')
const subpathOnlyPackagePath = join(fixtures, 'subpath-only-package')
const subpathOnlyDistPath = join(subpathOnlyPackagePath, 'dist')
const platformPackagePath = join(fixtures, 'platform-package')
const platformDistPath = join(platformPackagePath, 'dist')
const inferredNativePropsPath = join(fixtures, 'inferred-native-props')

// Keep the fixtures' relative build scripts and tsconfig paths intact without
// creating duplicate packages in the checkout's recursive workspace globs.
function prepareWorkspace() {
  mkdirSync(fixtures, { recursive: true })
  writeFileSync(
    join(workspace, 'package.json'),
    JSON.stringify({
      private: true,
      workspaces: ['devtools/package-build/__tests__/fixtures/*'],
    })
  )
  symlinkSync(
    join(repositoryRoot, 'node_modules'),
    join(workspace, 'node_modules'),
    'junction'
  )
  symlinkSync(join(repositoryRoot, 'tsconfig.json'), join(workspace, 'tsconfig.json'))
  for (const script of ['thestralui-build.js', 'thestralui-tsgo.js']) {
    symlinkSync(join(__dirname, '..', script), join(buildDir, script))
  }
  for (const name of [
    'simple-package',
    'watch-package',
    'js-main-package',
    'subpath-only-package',
    'platform-package',
    'inferred-native-props',
  ]) {
    const source = join(__dirname, 'fixtures', name)
    const inputs = ['package.json', 'tsconfig.json', 'src']
    if (name === 'inferred-native-props') inputs.push('consumer.ts')
    for (const input of inputs) {
      cpSync(join(source, input), join(fixtures, name, input), { recursive: true })
    }
  }
}

function outputManifest(root: string, prefix = ''): Record<string, string> {
  const manifest: Record<string, string> = {}
  for (const entry of readdirSync(join(root, prefix), { withFileTypes: true }).sort(
    (left, right) => left.name.localeCompare(right.name)
  )) {
    const relativePath = join(prefix, entry.name)
    if (entry.isDirectory()) {
      Object.assign(manifest, outputManifest(root, relativePath))
    } else if (entry.isFile()) {
      manifest[relativePath] = createHash('sha256')
        .update(readFileSync(join(root, relativePath)))
        .digest('hex')
    }
  }
  return manifest
}

describe('thestralui-build integration test', () => {
  aroundAll(async (run) => {
    expect(workspace.startsWith(repositoryRoot + sep)).toBe(false)
    try {
      prepareWorkspace()
      await run()
    } finally {
      dispose()
      expect(existsSync(workspace)).toBe(false)
    }
  })

  it('should build the package correctly', async () => {
    execSync('bun run build', { cwd: simplePackagePath })

    // Check if the output files exist
    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(true)
    expect(existsSync(distTypesFilePath)).toBe(true)

    // Check the content of the output files
    const cjsOutput = readFileSync(distCjsFilePath, 'utf-8')
    const esmOutput = readFileSync(distEsmFilePath, 'utf-8')
    expect(cjsOutput).toContain('Hello,')
    expect(esmOutput).toContain('Hello,')
    expect(esmOutput).toContain('./nested/index.mjs')
    expect(esmOutput).toContain('./star.mjs')
    expect(esmOutput).toContain('import("./lazy.mjs")')
    expect(esmOutput).toContain('./common.mjs')
    expect(readFileSync(join(distPath, 'esm', 'index.native.js'), 'utf-8')).toContain(
      './nativeOnly.native.js'
    )
    expect(cjsOutput).toContain('require("./star.cjs")')
    expect(cjsOutput).toContain('import("./lazy.cjs")')
    expect(cjsOutput).toContain('require("./common.cjs")')
    expect(cjsOutput).toContain('require("./explicit.native.cjs")')
    expect(cjsOutput).toContain('require("./explicit.ios.cjs")')
    expect(cjsOutput).toContain('require("./explicit.android.cjs")')
    expect(existsSync(join(distPath, 'cjs', 'explicit.native.cjs'))).toBe(true)
    expect(existsSync(join(distPath, 'cjs', 'explicit.ios.cjs'))).toBe(true)
    expect(existsSync(join(distPath, 'cjs', 'explicit.android.cjs'))).toBe(true)
    expect(readFileSync(join(distPath, 'cjs', 'index.native.js'), 'utf-8')).toContain(
      'require("./explicit.native.js")'
    )
    expect(readFileSync(join(distPath, 'cjs', 'index.native.js'), 'utf-8')).toContain(
      'require("./explicit.ios.js")'
    )
    expect(readFileSync(join(distPath, 'cjs', 'index.native.js'), 'utf-8')).toContain(
      'require("./explicit.android.js")'
    )
    expect(readFileSync(join(distPath, 'esm', 'index.native.js'), 'utf-8')).toContain(
      'from "./explicit.native.js"'
    )
    expect(readFileSync(join(distPath, 'esm', 'index.native.js'), 'utf-8')).toContain(
      'from "./explicit.ios.js"'
    )
    expect(readFileSync(join(distPath, 'esm', 'index.native.js'), 'utf-8')).toContain(
      'from "./explicit.android.js"'
    )
    expect(existsSync(join(distPath, 'esm', 'explicit.ios.js'))).toBe(true)
    expect(existsSync(join(distPath, 'esm', 'explicit.android.js'))).toBe(true)

    const require = createRequire(import.meta.url)
    const cjsModule = require(distCjsFilePath)
    const esmModule = await import(pathToFileURL(distEsmFilePath).href)
    expect(cjsModule.starMarker).toBe('star-marker')
    expect(cjsModule.dottedNameMarker).toBe('dotted-name-marker')
    expect(cjsModule.explicitNativeMarker).toBe('explicit-native-marker')
    expect(cjsModule.explicitIosMarker).toBe('explicit-ios-marker')
    expect(cjsModule.explicitAndroidMarker).toBe('explicit-android-marker')
    expect(cjsModule.loadCommon().commonMarker).toBe('common-marker')
    expect((await cjsModule.loadLazy()).default.lazyMarker).toBe('lazy-marker')
    expect(esmModule.starMarker).toBe('star-marker')
    expect(esmModule.dottedNameMarker).toBe('dotted-name-marker')
    expect((await esmModule.loadLazy()).lazyMarker).toBe('lazy-marker')

    const { build } = await import('esbuild')
    const downstreamBuild = await build({
      entryPoints: [distEsmFilePath],
      bundle: true,
      format: 'cjs',
      platform: 'node',
      write: false,
    })
    writeFileSync(downstreamBundlePath, downstreamBuild.outputFiles[0].contents)
    try {
      const downstreamModule = require(downstreamBundlePath)
      expect(downstreamModule.loadCommon().commonMarker).toBe('common-marker')
    } finally {
      unlinkSync(downstreamBundlePath)
    }
    expect(existsSync(join(distPath, 'cjs', 'index.cjs'))).toBe(true)
    expect(existsSync(join(distPath, 'esm', 'index.js'))).toBe(true)
    expect(existsSync(join(distPath, 'jsx', 'index.js'))).toBe(true)
    expect(existsSync(join(distPath, 'cjs', 'ignored.test-d.cjs'))).toBe(false)
    expect(existsSync(join(distPath, 'esm', 'ignored.test-d.mjs'))).toBe(false)
    expect(existsSync(join(simplePackagePath, 'types', 'ignored.test-d.d.ts'))).toBe(
      false
    )
    // spawns a real package build, which runs close to the 5s default on an idle
    // machine and over it on a loaded one
  }, 15000)

  it('rebuilds declarations when incremental state outlives the output', () => {
    execSync('bun run build', { cwd: simplePackagePath })
    execSync(
      'node ../../../thestralui-tsgo.js --project tsconfig.json --declaration --emitDeclarationOnly --declarationMap true --outDir types --rootDir src --tsBuildInfoFile tsconfig.tsbuildinfo',
      { cwd: simplePackagePath }
    )
    expect(existsSync(join(simplePackagePath, 'tsconfig.tsbuildinfo'))).toBe(true)

    rmSync(join(simplePackagePath, 'types'), { recursive: true, force: true })
    execSync('bun run build', { cwd: simplePackagePath })

    expect(existsSync(distTypesFilePath)).toBe(true)
    expect(existsSync(join(simplePackagePath, 'tsconfig.tsbuildinfo'))).toBe(false)
  })

  it('keeps inferred native props strict in emitted consumers', () => {
    // A native barrel supplied as index.d.ts must resolve on the first build.
    const src = join(inferredNativePropsPath, 'src')
    mkdirSync(join(src, 'native'), { recursive: true })
    writeFileSync(join(src, 'native/index.d.ts'), 'export type Size = number\n')
    writeFileSync(join(src, 'sizes.ts'), "export type { Size } from './native'\n")
    execSync('bun run build', {
      cwd: inferredNativePropsPath,
      env: { ...process.env, SKIP_JS: '1' },
    })
    expect(
      readFileSync(join(inferredNativePropsPath, 'types/sizes.d.ts'), 'utf8')
    ).toContain("from './native/index.js'")
    execSync(
      'node ../../../thestralui-tsgo.js --ignoreConfig --noEmit --strict --skipLibCheck --module Preserve --moduleResolution Bundler --target es2020 --types node,react consumer.ts',
      { cwd: inferredNativePropsPath }
    )
  })

  it('should bundle the package correctly', () => {
    execSync('bun run build:bundle', { cwd: simplePackagePath })

    // Check if the output files exist
    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(true)

    // Check the content of the output files
    const cjsOutput = readFileSync(distCjsFilePath, 'utf-8')
    const esmOutput = readFileSync(distEsmFilePath, 'utf-8')
    expect(cjsOutput).toContain('Hello,')
    expect(esmOutput).toContain('Hello,')
    expect(existsSync(join(distPath, 'cjs', 'index.cjs'))).toBe(true)
    expect(existsSync(join(distPath, 'esm', 'index.js'))).toBe(true)
    expect(existsSync(join(distPath, 'jsx', 'index.js'))).toBe(true)
  })

  it('should skip mjs files when --skip-mjs is used', () => {
    execSync('rm -rf dist && rm -rf types', { cwd: simplePackagePath })
    execSync('bun run build:skip-mjs', { cwd: simplePackagePath })

    // Check if the output files exist
    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(false)
    expect(existsSync(join(distPath, 'cjs', 'index.cjs'))).toBe(true)
  })

  it('should skip sourcemaps when --skip-sourcemaps is used', () => {
    execSync('rm -rf dist && rm -rf types', { cwd: simplePackagePath })
    execSync('bun run build:skip-sourcemaps', { cwd: simplePackagePath })

    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(true)
    expect(existsSync(distTypesFilePath)).toBe(true)
    expect(existsSync(join(distPath, 'cjs', 'index.cjs.map'))).toBe(false)
    expect(existsSync(join(distPath, 'esm', 'index.mjs.map'))).toBe(false)
    expect(existsSync(join(simplePackagePath, 'types', 'index.d.ts.map'))).toBe(false)

    const cjsOutput = readFileSync(distCjsFilePath, 'utf-8')
    const esmOutput = readFileSync(distEsmFilePath, 'utf-8')
    const typesOutput = readFileSync(distTypesFilePath, 'utf-8')

    expect(cjsOutput).not.toContain('sourceMappingURL=')
    expect(esmOutput).not.toContain('sourceMappingURL=')
    expect(typesOutput).not.toContain('sourceMappingURL=')
  })

  it('makes a JS-only build independent of earlier declaration map output', () => {
    const mapPath = distTypesFilePath + '.map'
    execSync('bun run build', { cwd: simplePackagePath })
    expect(existsSync(mapPath)).toBe(true)
    const declaration = readFileSync(distTypesFilePath, 'utf8') + '\n// local edit\n'
    writeFileSync(distTypesFilePath, declaration)

    try {
      execSync('bun run build --skip-types', { cwd: simplePackagePath })
      expect(existsSync(mapPath)).toBe(false)
      expect(readFileSync(distTypesFilePath, 'utf8')).toBe(declaration)
      expect(existsSync(distEsmFilePath + '.map')).toBe(true)
    } finally {
      execSync('bun run build', { cwd: simplePackagePath })
    }
    expect(existsSync(mapPath)).toBe(true)
  })

  it('should ignore base URL when --ignore-base-url is used', () => {
    execSync('bun run build:ignore-base-url', { cwd: simplePackagePath })

    // Check if the output files exist
    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(true)
  })

  it('should rebuild the package on file change when --watch is used', async () => {
    const watchProcess = spawn(
      'node',
      [
        join(__dirname, '..', 'thestralui-build-workspace.js'),
        '--watch',
        '--skip-types',
        '--filter',
        'thestralui-build-test-watch-package',
      ],
      { cwd: workspace }
    )

    try {
      const originalContent = readFileSync(watchSrcFilePath, 'utf-8')
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout waiting for build to complete'))
        }, 15000)

        let initialBuildComplete = false
        let fileModified = false
        const replacementGreeting = originalContent.includes('Hi,') ? 'Hey' : 'Hi'

        const onData = (data: Buffer) => {
          console.log('Watch process output:', data.toString())
          if (data.toString().includes('built thestralui-build-test-watch-package')) {
            if (!initialBuildComplete) {
              initialBuildComplete = true
              console.log('Initial build complete, modifying file...')
              // Modify the source file
              const newContent = `export const greet = (name: string): string => {
  return \`${replacementGreeting}, \${name}!\`;
};`
              writeFileSync(watchSrcFilePath, newContent)
              fileModified = true
            } else if (fileModified) {
              console.log('Rebuild after file modification complete')
              // Check the updated content of the output file
              const output = readFileSync(watchDistCjsFilePath, 'utf-8')
              expect(output).toContain(`${replacementGreeting},`)
              for (const format of ['cjs', 'esm']) {
                const native = readFileSync(
                  join(watchDistPath, format, 'watch.native.js'),
                  'utf8'
                )
                expect(native).toContain(`${replacementGreeting},`)
              }

              watchProcess.stdout.off('data', onData)
              clearTimeout(timeout)
              resolve()
            }
          }
        }
        watchProcess.stdout.on('data', onData)
      })
    } finally {
      watchProcess.kill()
    }
  }, 15000)

  it('should generate correct platform-specific output', async () => {
    const manifest = readFileSync(simplePackageJsonPath, 'utf8')
    const componentDir = join(simplePackagePath, 'src', 'components')
    const component = join(componentDir, 'bindings.tsx')
    const target = join(componentDir, 'target.ts')
    const runtime = join(simplePackagePath, 'src', 'runtime')
    const environment = join(runtime, 'environment.ts')
    mkdirSync(componentDir, { recursive: true })
    mkdirSync(runtime, { recursive: true })
    try {
      const pkg = JSON.parse(manifest)
      // A consumer may already have resolved a generated file before the
      // next build starts. It must still exist when afterEmit runs.
      mkdirSync(join(distPath, 'esm'), { recursive: true })
      writeFileSync(join(distPath, 'esm', 'index.origin.mjs'), 'previous')
      pkg.scripts.afterEmit = `node -e "
        const fs = require('node:fs')
        const origin = 'dist/esm/index.origin.mjs'
        require('node:assert/strict').equal(fs.readFileSync(origin, 'utf8'), 'previous')
        fs.copyFileSync('dist/peers/react/useState.mjs', 'dist/selected.mjs')
        fs.copyFileSync('dist/selected.mjs', origin)
        fs.writeFileSync(process.env.THESTRALUI_BUILD_OUTPUTS, JSON.stringify([origin]))
      "`
      writeFileSync(
        simplePackageJsonPath,
        JSON.stringify({
          ...pkg,
          name: '@thestralui/ui',
          thestralui: { ring: 'ui' },
        })
      )
      writeFileSync(
        environment,
        "export const isWeb = process.env.THESTRALUI_TARGET !== 'native'"
      )
      writeFileSync(
        target,
        `
        import { isWeb as browser } from '../runtime/environment'
        export function target() {
          return browser ? 'browser-path' : 'device-path'
        }
        export function shadow(browser: boolean) {
          return { browser }
        }
        `
      )
      writeFileSync(
        component,
        `
        'use client'
        import * as React from 'react'
        import Default, { useState as state } from 'react'
        export { React, Default, state }
        export { target, shadow } from './target'
        function lookup() { return React.Fragment }
        export const fragment = /* @__PURE__ */ lookup()
        export function render() { return <div /> }
      `
      )
      execSync('bun run build', { cwd: simplePackagePath })
    } finally {
      writeFileSync(simplePackageJsonPath, manifest)
      rmSync(component, { force: true })
      rmSync(environment, { force: true })
      rmSync(target, { force: true })
    }

    const origin = join(distPath, 'esm', 'index.origin.mjs')
    expect(readFileSync(origin, 'utf8')).toContain('export { useState } from "react"')
    const file = join(distPath, 'esm', 'components', 'bindings')
    const output = readFileSync(file + '.mjs', 'utf8')
    expect(readFileSync(join(distPath, 'selected.mjs'), 'utf8')).toContain(
      'export { useState } from "react"'
    )
    expect(output).toMatch(/^["']use client["']/)
    expect(output).toMatch(/@__PURE__\s*\*\/\s*lookup\(/)
    expect(output).toContain('from "../../peers/react/useState.mjs"')
    expect(output).toContain('from "../../peers/jsx-runtime/jsx.mjs"')
    expect(readFileSync(file + '.native.js', 'utf8')).toContain('from "react"')
    expect(
      readFileSync(join(distPath, 'cjs', 'components', 'bindings.cjs'), 'utf8')
    ).toContain('require("react")')
    const bindings = await import(pathToFileURL(file + '.mjs').href)
    const react = await import('react')
    const namespace = readFileSync(
      join(distPath, 'peers', 'react', 'namespace.mjs'),
      'utf8'
    )
    expect(namespace).toContain('import * as namespace from "react"')
    expect(namespace).toContain('export { namespace }')
    const targetFile = join(distPath, 'esm', 'components', 'target')
    const browser = readFileSync(targetFile + '.mjs', 'utf8')
    expect(browser).not.toContain('runtime/environment')
    expect(browser).not.toContain('device-path')
    expect(output).not.toContain('runtime/environment')
    expect(output).not.toContain('device-path')
    expect(bindings.target()).toBe('browser-path')
    expect(bindings.shadow(false)).toEqual({ browser: false })
    expect(readFileSync(targetFile + '.native.js', 'utf8')).toContain('device-path')
    expect(bindings.React.useState).toBe(react.useState)
    expect(bindings.Default).toBe(react.default)
    expect(bindings.state).toBe(react.useState)
    expect(bindings.render().type).toBe('div')

    let current = 0
    const port = await import(pathToFileURL(distEsmFilePath).href + '?selected')
    port.bindValues({
      readValue: () => 0,
      writeValue: (n: number) => {
        current = n
      },
    })
    port.__bindValues_readValue(() => current)
    port.writeValue(9)
    expect(port.readValue()).toBe(9)

    const webRing = await readFile(distEsmFilePath, 'utf8')
    expect(webRing).toContain('__bindValues_readValue(host.readValue)')
    expect(webRing).toContain('__bindValues_writeValue(host.writeValue)')
    execSync('bun run build', { cwd: simplePackagePath })
    expect(existsSync(origin)).toBe(false)

    const distCjsWebFilePath = join(distPath, 'cjs', 'index.cjs')
    const distCjsNativeFilePath = join(distPath, 'cjs', 'index.native.js')

    // Check if the output files exist
    expect(existsSync(distCjsWebFilePath)).toBe(true)
    expect(existsSync(distCjsNativeFilePath)).toBe(true)

    // Read the content of the output files
    const webOutput = await readFile(distCjsWebFilePath, 'utf-8')
    const nativeOutput = await readFile(distCjsNativeFilePath, 'utf-8')

    // Check for platform-specific content in web output
    expect(webOutput).toContain('salutation = "Hi"')
    expect(webOutput).not.toContain('salutation = "Hey"')
    expect(webOutput).not.toContain('process.env.THESTRALUI_TARGET')

    // Check for platform-specific content in native output
    expect(nativeOutput).toContain('salutation = "Hey"')
    expect(nativeOutput).not.toContain('salutation = "Hi"')
    expect(nativeOutput).not.toContain('process.env.THESTRALUI_TARGET')

    // Turbopack only tracks direct assignments as updates to live exports.
    const webEsm = await readFile(distEsmFilePath, 'utf8')
    const nativeEsm = await readFile(join(distPath, 'esm', 'index.native.js'), 'utf8')
    expect(webEsm).toContain('readValue = host.readValue')
    expect(webEsm).toContain('writeValue = host.writeValue')
    expect(nativeEsm).toMatch(/\(\{\s*readValue,\s*writeValue\s*\} = host\)/)
    const api = await import(pathToFileURL(distEsmFilePath).href)
    current = 0
    api.bindValues({
      readValue: () => current,
      writeValue: (value: number) => {
        current = value
      },
    })
    api.writeValue(7)
    expect(api.readValue()).toBe(7)
    expect(nativeEsm).not.toContain('__bindValues')
    // Check that the common code is present in both outputs
    expect(webOutput).toContain('greet:')
    expect(nativeOutput).toContain('greet:')
  })

  it('should prune imports left unused after platform DCE', async () => {
    execSync('bun run build', { cwd: simplePackagePath })

    const webOutput = await readFile(join(distPath, 'esm', 'index.mjs'), 'utf-8')
    const nativeOutput = await readFile(join(distPath, 'esm', 'index.native.js'), 'utf-8')
    const nativeOnlyOutput = await readFile(
      join(distPath, 'esm', 'nativeOnly.native.js'),
      'utf-8'
    )

    expect(webOutput).toContain('web-import-marker')
    expect(webOutput).not.toContain('native-import-marker')
    expect(webOutput).not.toContain('getNativeOnlyMarker')
    expect(webOutput).not.toContain('./nativeOnly')
    expect(webOutput).toContain('process.env.NODE_ENV === "test"')
    expect(webOutput).toContain('process.env.NODE_ENV === "development"')

    expect(nativeOutput).toContain('getNativeOnlyMarker')
    expect(nativeOnlyOutput).toContain('native-import-marker')
    expect(nativeOutput).toContain('from "./nativeOnly.native.js"')
    expect(nativeOutput).toContain('from "./nested/index.native.js"')
    expect(nativeOutput).not.toContain('from "./nativeOnly"')
    expect(nativeOutput).not.toContain('from "./nested"')
  })

  it('should emit a real require() (not the throwing __require shim) for native esm', async () => {
    execSync('bun run build', { cwd: simplePackagePath })

    const nativeOutput = await readFile(join(distPath, 'esm', 'index.native.js'), 'utf-8')
    const webOutput = await readFile(join(distPath, 'esm', 'index.mjs'), 'utf-8')

    // native keeps the require behind the DCE guard, but as a real require() that Metro
    // can statically resolve — never the __require() call site that throws at runtime
    expect(nativeOutput).toContain('require("lodash.debounce")')
    // no __require() call sites — that shim throws "Dynamic require ... is not supported"
    expect(nativeOutput).not.toContain('__require(')

    // web DCE strips the native branch entirely, so the require never leaks into web
    expect(webOutput).toContain('web-require-marker')
    expect(webOutput).not.toContain('lodash.debounce')
  })

  it('should keep side-effectful native statements outside dev-only guards', async () => {
    execSync('bun run build', { cwd: simplePackagePath })

    const nativeOutputPath = join(distPath, 'esm', 'index.native.js')
    const nativeOutput = await readFile(nativeOutputPath, 'utf-8')

    expect(nativeOutput).toContain('runNativeSideEffect(items);')
    expect(nativeOutput).toContain('native-only-marker')
    expect(nativeOutput).toContain('native-logical-marker')
    expect(nativeOutput).not.toContain('if (runNativeSideEffect(')
    expect(nativeOutput).not.toContain('if (false)')
    expect(nativeOutput).not.toContain('if (true)')
    expect(nativeOutput).not.toContain('runNativeSideEffect(items), process.env.NODE_ENV')
    expect(nativeOutput).not.toContain('web-only-marker')
    expect(nativeOutput).not.toContain('web-logical-marker')
    expect(nativeOutput).not.toContain('&& items.push(')
  })

  it('should minify the output when MINIFY=true is set', () => {
    // Build without minification and cache file sizes
    execSync('bun run build', { cwd: simplePackagePath })
    const originalCjsSize = statSync(distCjsFilePath).size
    const originalEsmSize = statSync(distEsmFilePath).size
    const originalCjsOutput = readFileSync(distCjsFilePath, 'utf-8')
    const originalEsmOutput = readFileSync(distEsmFilePath, 'utf-8')

    // Clean up the output
    execSync('rm -rf dist && rm -rf types', { cwd: simplePackagePath })

    // Build with minification
    execSync('bun run build:minify', { cwd: simplePackagePath })

    // Check if the output files exist
    expect(existsSync(distCjsFilePath)).toBe(true)
    expect(existsSync(distEsmFilePath)).toBe(true)

    // Check if the minified output is smaller
    const minifiedCjsSize = statSync(distCjsFilePath).size
    const minifiedEsmSize = statSync(distEsmFilePath).size
    expect(minifiedCjsSize).toBeLessThan(originalCjsSize)
    expect(minifiedEsmSize).toBeLessThan(originalEsmSize)

    // Check the content of the minified output files
    const cjsOutput = readFileSync(distCjsFilePath, 'utf-8')
    const esmOutput = readFileSync(distEsmFilePath, 'utf-8')

    // Check for absence of excessive whitespace in minified output
    expect(cjsOutput).not.toMatch(/^\s+$/m) // No lines with only whitespace
    expect(esmOutput).not.toMatch(/^\s+$/m) // No lines with only whitespace

    // Check that the number of lines is reduced
    expect(cjsOutput.split('\n').length).toBeLessThanOrEqual(
      originalCjsOutput.split('\n').length
    )
    expect(esmOutput.split('\n').length).toBeLessThanOrEqual(
      originalEsmOutput.split('\n').length
    )
  })

  it('prunes stale outputs only after a successful build', () => {
    const staleTypesPath = join(simplePackagePath, 'types', 'stale.d.ts')
    const staleCjsPath = join(distPath, 'cjs', 'stale-output.cjs')
    const staleEsmPath = join(distPath, 'esm', 'stale-output.mjs')
    const oldPeers = join(distPath, 'esm', 'peers')

    try {
      writeFileSync(temporaryStaleSourcePath, 'export const staleOutput = true\n')
      execSync('bun run build', { cwd: simplePackagePath })

      expect(existsSync(staleCjsPath)).toBe(true)
      expect(existsSync(staleEsmPath)).toBe(true)

      writeFileSync(staleTypesPath, 'stale')
      mkdirSync(join(oldPeers, 'react'), { recursive: true })
      mkdirSync(join(oldPeers, 'jsx-runtime'), { recursive: true })
      writeFileSync(join(oldPeers, 'react', 'namespace.mjs'), 'stale')
      rmSync(temporaryStaleSourcePath)
      execSync('bun run build', { cwd: simplePackagePath })

      expect(existsSync(staleCjsPath)).toBe(false)
      expect(existsSync(staleEsmPath)).toBe(false)
      expect(existsSync(staleTypesPath)).toBe(false)
      expect(existsSync(oldPeers)).toBe(false)
      expect(readdirSync(join(distPath, 'esm'))).not.toContain('stale-output.mjs')
    } finally {
      rmSync(temporaryStaleSourcePath, { force: true })
    }
  })

  it('keeps the previous dist loadable when a build fails', async () => {
    execSync('bun run build', { cwd: simplePackagePath })
    const distBefore = outputManifest(distPath)
    const cjsBefore = readFileSync(distCjsFilePath, 'utf-8')
    const esmBefore = readFileSync(distEsmFilePath, 'utf-8')
    let failed = false

    try {
      writeFileSync(temporaryFailureSourcePath, 'export const buildFailure: string = 1\n')
      try {
        execSync('bun run build', {
          cwd: simplePackagePath,
          stdio: 'pipe',
        })
      } catch {
        failed = true
      }
    } finally {
      rmSync(temporaryFailureSourcePath, { force: true })
    }

    expect(failed).toBe(true)
    expect(outputManifest(distPath)).toEqual(distBefore)
    expect(
      readdirSync(simplePackagePath).filter((file) =>
        file.startsWith('.thestralui-build-tsconfig-')
      )
    ).toEqual([])
    expect(existsSync(join(simplePackagePath, '.thestralui-build-lock'))).toBe(false)
    expect(readFileSync(distCjsFilePath, 'utf-8')).toBe(cjsBefore)
    expect(readFileSync(distEsmFilePath, 'utf-8')).toBe(esmBefore)

    const require = createRequire(import.meta.url)
    const resolvedCjs = require.resolve(distCjsFilePath)
    delete require.cache[resolvedCjs]
    expect(require(resolvedCjs).greet('failure')).toBe('Hello, failure!')

    const cacheKey = `failed-build-${Date.now()}`
    const esmModule = await import(`${pathToFileURL(distEsmFilePath).href}?${cacheKey}`)
    expect(esmModule.greet('failure')).toBe('Hello, failure!')
  })

  it('keeps dist unchanged during a types-only build', () => {
    execSync('bun run build', { cwd: simplePackagePath })
    const cjsBefore = readFileSync(distCjsFilePath, 'utf-8')
    const esmBefore = readFileSync(distEsmFilePath, 'utf-8')

    execSync('bun run build', {
      cwd: simplePackagePath,
      env: { ...process.env, SKIP_JS: '1' },
    })

    expect(readFileSync(distCjsFilePath, 'utf-8')).toBe(cjsBefore)
    expect(readFileSync(distEsmFilePath, 'utf-8')).toBe(esmBefore)
  })

  it('does not prune prior afterBuild artifacts when afterBuild fails', () => {
    execSync('bun run build', { cwd: simplePackagePath })
    const originalPackageJson = readFileSync(simplePackageJsonPath, 'utf-8')
    const originalSource = readFileSync(srcFilePath, 'utf-8')
    const afterBuildArtifact = join(distPath, 'after-build-marker.cjs')
    writeFileSync(afterBuildArtifact, 'previous afterBuild output\n')
    const distBefore = outputManifest(distPath)

    try {
      const packageJson = JSON.parse(originalPackageJson)
      packageJson.scripts.afterBuild = 'node -e "process.exit(1)"'
      writeFileSync(simplePackageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`)
      writeFileSync(
        srcFilePath,
        originalSource.replace(`Hello, \${name}!`, `Changed, \${name}!`)
      )

      let failed = false
      try {
        execSync('bun run build', { cwd: simplePackagePath, stdio: 'pipe' })
      } catch {
        failed = true
      }

      expect(failed).toBe(true)
      expect(outputManifest(distPath)).toEqual(distBefore)
      expect(readFileSync(afterBuildArtifact, 'utf-8')).toBe(
        'previous afterBuild output\n'
      )
    } finally {
      writeFileSync(simplePackageJsonPath, originalPackageJson)
      writeFileSync(srcFilePath, originalSource)
      rmSync(afterBuildArtifact, { force: true })
    }
  })

  it('does not follow symlinked directories while pruning dist', () => {
    execSync('bun run build', { cwd: simplePackagePath })
    const outsideDir = join(simplePackagePath, 'outside-dist-marker')
    const outsideFile = join(outsideDir, 'keep.js')
    const linkedDir = join(distPath, 'esm', 'linked-outside')

    try {
      mkdirSync(outsideDir)
      writeFileSync(outsideFile, 'keep\n')
      symlinkSync('../../outside-dist-marker', linkedDir, 'dir')

      execSync('bun run build', { cwd: simplePackagePath })

      expect(readFileSync(outsideFile, 'utf-8')).toBe('keep\n')
      expect(existsSync(linkedDir)).toBe(false)
    } finally {
      rmSync(linkedDir, { force: true })
      rmSync(outsideDir, { force: true, recursive: true })
    }
  })

  it('should keep only the required js aliases after postprocessing', () => {
    execSync('bun run build', { cwd: simplePackagePath })

    const distFiles = execSync('find dist -type f | sort', {
      cwd: simplePackagePath,
      encoding: 'utf-8',
    })
      .trim()
      .split('\n')
      .map((file) => file.replace(/^dist\//, ''))

    expect(distFiles).toContain('cjs/index.cjs')
    expect(distFiles).toContain('esm/index.js')
    expect(distFiles).toContain('esm/index.js.map')
    expect(distFiles).toContain('jsx/index.js')
    expect(distFiles).toContain('jsx/index.js.map')
    expect(distFiles).toContain('cjs/index.cjs')
    expect(distFiles).toContain('esm/index.mjs')
    expect(distFiles).toContain('esm/nested/index.mjs')
  })

  it('should keep explicit cjs .js mains as final output', () => {
    execSync('bun run build', { cwd: jsMainPackagePath })

    expect(existsSync(join(jsMainDistPath, 'cjs', 'index.js'))).toBe(true)
    expect(existsSync(join(jsMainDistPath, 'cjs', 'index.mjs'))).toBe(false)
    expect(existsSync(join(jsMainDistPath, 'esm', 'index.mjs'))).toBe(true)
    expect(readFileSync(join(jsMainPackagePath, 'types/index.d.ts'), 'utf8')).toContain(
      "from './vendor.js'"
    )
    expect(readFileSync(join(jsMainPackagePath, 'types/vendor.d.ts'), 'utf8')).toContain(
      'vendorWidth = 12'
    )
  })

  it('preserves a flat CommonJS entry when a package also ships ES modules', async () => {
    const manifest = join(jsMainPackagePath, 'package.json')
    const original = readFileSync(manifest, 'utf8')
    try {
      writeFileSync(
        manifest,
        JSON.stringify({ ...JSON.parse(original), main: './dist/index.cjs' })
      )
      execSync('bun run build', { cwd: jsMainPackagePath })
      const require = createRequire(manifest)
      const cjs = require('./dist/index.cjs')
      const esm = await import(pathToFileURL(join(jsMainDistPath, 'esm/index.mjs')).href)
      expect(cjs).toMatchObject({ ...esm })
    } finally {
      writeFileSync(manifest, original)
    }
  })

  it('builds subpath-only packages without advertising a root entry', () => {
    execSync('bun run build', { cwd: subpathOnlyPackagePath })

    expect(existsSync(join(subpathOnlyDistPath, 'cjs', 'feature.cjs'))).toBe(true)
    expect(existsSync(join(subpathOnlyDistPath, 'esm', 'feature.mjs'))).toBe(true)
    expect(existsSync(join(subpathOnlyPackagePath, 'types', 'feature.d.ts'))).toBe(true)

    const packageJson = JSON.parse(
      readFileSync(join(subpathOnlyPackagePath, 'package.json'), 'utf-8')
    )
    expect(packageJson).not.toHaveProperty('main')
    expect(packageJson).not.toHaveProperty('module')
    expect(packageJson).not.toHaveProperty('types')
    expect(packageJson.exports['.']).toBeUndefined()
  })

  it('should ship .ios/.android files and leave their imports extensionless on native', async () => {
    execSync('rm -rf dist', { cwd: platformPackagePath })
    execSync('bun run build', { cwd: platformPackagePath })

    // native esm ships each platform file with its own code
    const iosOutput = await readFile(
      join(platformDistPath, 'esm', 'Widget.ios.js'),
      'utf-8'
    )
    const androidOutput = await readFile(
      join(platformDistPath, 'esm', 'Widget.android.js'),
      'utf-8'
    )
    expect(iosOutput).toContain('ios-widget')
    expect(androidOutput).toContain('android-widget')

    // base becomes the .native fallback
    const nativeOutput = await readFile(
      join(platformDistPath, 'esm', 'Widget.native.js'),
      'utf-8'
    )
    expect(nativeOutput).toContain('base-widget')

    // importer stays extensionless so the RN bundler picks per platform
    const nativeImporter = await readFile(
      join(platformDistPath, 'esm', 'index.native.js'),
      'utf-8'
    )
    expect(nativeImporter).toContain('from "./Widget"')
    expect(nativeImporter).not.toContain('Widget.native.js')

    // native cjs keeps the platform files and the extensionless require
    expect(existsSync(join(platformDistPath, 'cjs', 'Widget.ios.js'))).toBe(true)
    expect(existsSync(join(platformDistPath, 'cjs', 'Widget.android.js'))).toBe(true)
    const nativeCjsImporter = await readFile(
      join(platformDistPath, 'cjs', 'index.native.js'),
      'utf-8'
    )
    expect(nativeCjsImporter).not.toContain('Widget.native.js')

    // web output is unchanged: base only, fully specified
    const webOutput = await readFile(join(platformDistPath, 'esm', 'Widget.mjs'), 'utf-8')
    expect(webOutput).toContain('base-widget')
    expect(webOutput).not.toContain('ios-widget')
    expect(webOutput).not.toContain('android-widget')
    const webImporter = await readFile(
      join(platformDistPath, 'esm', 'index.mjs'),
      'utf-8'
    )
    expect(webImporter).toContain('./Widget.mjs')

    // platform files ship in native .js/.cjs form, never as web .mjs
    const shipped = execSync(
      'find dist \\( -name "*.ios.*" -o -name "*.android.*" \\) | sort',
      {
        cwd: platformPackagePath,
        encoding: 'utf-8',
      }
    )
      .trim()
      .split('\n')
      .filter(Boolean)
    expect(shipped.length).toBeGreaterThan(0)
    for (const file of shipped) {
      expect(file).toMatch(/\.(ios|android)\.c?js(\.map)?$/)
    }
  })
})
