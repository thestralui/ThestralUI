import { execFileSync, execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { temporaryDirectory } from 'tempy'
import {
  createStarterSource,
  readManifest,
  root,
  starterPath,
  workspaceManifests,
} from './starter-fixture'

describe('remix starter', () => {
  const dir = path.join(root, starterPath)

  it('has workspace:* thestralui deps', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'))
    expect(pkg.dependencies).not.toHaveProperty('thestralui/presets/v6')
    expect(
      readManifest(path.join(root, workspaceManifests.thestralui)).exports
    ).toHaveProperty(['./presets/v6'])
    expect(pkg.dependencies['thestralui']).toBe('workspace:*')
    expect(pkg.devDependencies['@thestralui/vite-plugin']).toBe('workspace:*')
  })

  it('does not depend on @thestralui/cli or thestralui/styling directly', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'))
    expect(pkg.dependencies?.['@thestralui/cli']).toBeUndefined()
    expect(pkg.dependencies?.['thestralui/styling']).toBeUndefined()
  })

  it('uses v6 thestralui config', () => {
    const config = fs.readFileSync(path.join(dir, 'thestralui.config.ts'), 'utf-8')
    expect(config).toContain('thestralui/presets/v6')
  })

  it('imports from thestralui not thestralui/styling', () => {
    const root = fs.readFileSync(path.join(dir, 'app/root.tsx'), 'utf-8')
    const index = fs.readFileSync(path.join(dir, 'app/routes/_index.tsx'), 'utf-8')
    expect(root).toContain("from 'thestralui'")
    expect(root).not.toContain('thestralui/styling')
    expect(index).toContain("from 'thestralui'")
    expect(index).not.toContain('thestralui/styling')
  })

  it('builds for web', () => {
    execSync('bun run build:web', { cwd: dir })
    expect(fs.existsSync(path.join(dir, 'build'))).toBe(true)
  }, 120_000)
})

describe('workspace version rewriting', () => {
  it('rewrites workspace:* to real versions', () => {
    const tmpDir = temporaryDirectory()
    try {
      const { source, commit } = createStarterSource(tmpDir)
      const starter = path.join(source, starterPath, 'package.json')
      fs.writeFileSync(path.join(source, starterPath, '.npmrc'), 'save-exact=true\n')
      const pkg = readManifest(starter)
      pkg.dependencies.react = '19.1.0'
      pkg.devDependencies.typescript = '~5.9.2'
      fs.writeFileSync(starter, JSON.stringify(pkg))
      const releaseVersion = '6.1.0'
      for (const manifest of Object.values(workspaceManifests)) {
        const file = path.join(source, manifest)
        fs.writeFileSync(
          file,
          JSON.stringify({ ...readManifest(file), version: releaseVersion })
        )
      }
      commit()

      const directory = 'nested/test-project'
      const output = execFileSync(
        process.execPath,
        [
          path.join(__dirname, '../run.js'),
          directory,
          '--template',
          'remix',
          '--skip-install',
        ],
        {
          cwd: tmpDir,
          encoding: 'utf8',
          env: {
            ...process.env,
            THESTRALUI_STARTER_SOURCE: source,
            THESTRALUI_STARTER_REF: 'main',
            GIT_ALLOW_PROTOCOL: 'file',
            FORCE_COLOR: '0',
          },
        }
      )
      const result = readManifest(path.join(tmpDir, directory, 'package.json'))
      const version = `^${releaseVersion}`
      expect(output).toContain(`cd ${directory}`)
      expect(result.name).toBe('test-project')
      expect(fs.readFileSync(path.join(tmpDir, directory, '.npmrc'), 'utf8')).toMatch(
        /\$\{NODE_AUTH_TOKEN\}\nsave-exact=true\n$/
      )
      expect(result.dependencies).not.toHaveProperty('thestralui/presets/v6')
      expect(
        fs.readFileSync(path.join(tmpDir, directory, 'thestralui.config.ts'), 'utf8')
      ).toContain("from 'thestralui/presets/v6'")
      expect(result.dependencies['thestralui']).toBe(
        `npm:@thestralui/thestralui@${version}`
      )
      expect(result.dependencies['react']).toBe('19.1.0')
      expect(result.devDependencies['@thestralui/vite-plugin']).toBe(version)
      expect(result.devDependencies['typescript']).toBe('~5.9.2')
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})
