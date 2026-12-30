import { execFile, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { temporaryDirectory } from 'tempy'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  createStarterSource,
  root,
  starterPath,
  workspaceManifests,
  readManifest,
} from './starter-fixture'

let tempDir: string
let source: string
const cliPath = path.resolve(__dirname, '../run.js')
const essentialFiles = [
  'package.json',
  'tsconfig.json',
  '.npmrc',
  'app/root.tsx',
  'app/routes/_index.tsx',
  'thestralui.config.ts',
]

beforeAll(() => {
  tempDir = temporaryDirectory()
  const fixture = createStarterSource(tempDir)
  source = fixture.source
  const { git, commit } = fixture
  git('switch', '-qc', 'test-ref')
  fs.writeFileSync(path.join(source, starterPath, 'fixture-ref.txt'), 'test-ref\n')
  const umbrellaFile = path.join(source, workspaceManifests.thestralui)
  fs.writeFileSync(
    umbrellaFile,
    JSON.stringify({ ...readManifest(umbrellaFile), version: '99.0.1' })
  )
  commit()
})

afterAll(() => {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true })
})

function runCli(
  args: string[],
  answers: [string, string][] = [],
  ref = ''
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      [cliPath, ...args],
      {
        cwd: tempDir,
        env: {
          ...process.env,
          THESTRALUI_STARTER_SOURCE: source,
          THESTRALUI_STARTER_REF: ref,
          GIT_ALLOW_PROTOCOL: 'file',
          GIT_TERMINAL_PROMPT: '0',
          FORCE_COLOR: '0',
        },
        timeout: 10_000,
      },
      (error, stdout, stderr) => {
        if (error) reject(new Error(`${error.message}\n${stdout}\n${stderr}`))
        else resolve(stdout + stderr)
      }
    )
    let output = ''
    child.stdout?.on('data', (chunk) => {
      output += chunk
      if (answers[0] && output.includes(answers[0][0])) {
        child.stdin?.write(answers.shift()![1])
      }
    })
  })
}

describe('create-thestralui CLI', () => {
  const projectName = 'test-project'
  let projectPath: string
  let output: string

  beforeAll(async () => {
    projectPath = path.join(tempDir, projectName)
    output = await runCli(
      ['--skip-install'],
      [
        ['Project name:', `${projectName}\r`],
        ['Pick a template:', '\r'],
      ]
    )
  })

  it('should create the project directory', () => {
    expect(fs.existsSync(projectPath)).toBe(true)
  })

  it('should create essential files', () => {
    essentialFiles.forEach((file) => {
      expect(fs.existsSync(path.join(projectPath, file))).toBe(true)
    })
    expect(fs.existsSync(path.join(projectPath, '.git'))).toBe(false)
    expect(fs.existsSync(path.join(projectPath, 'fixture-ref.txt'))).toBe(false)
    expect(fs.existsSync(path.join(projectPath, 'node_modules'))).toBe(false)
    const pkg = readManifest(path.join(projectPath, 'package.json'))
    expect(pkg.name).toBe(projectName)
    expect(pkg.dependencies.thestralui).toBe(
      `npm:@thestralui/thestralui@^${readManifest(path.join(root, workspaceManifests.thestralui)).version}`
    )
    expect(fs.readFileSync(path.join(projectPath, '.npmrc'), 'utf8')).toBe(
      `@thestralui:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=\${NODE_AUTH_TOKEN}\n`
    )
    expect(pkg.dependencies).not.toHaveProperty('thestralui/presets/v6')
    expect(
      fs.readFileSync(path.join(projectPath, 'thestralui.config.ts'), 'utf8')
    ).toContain("from 'thestralui/presets/v6'")
    expect(pkg.devDependencies['@thestralui/vite-plugin']).toBe(
      `^${readManifest(path.join(root, workspaceManifests.vitePlugin)).version}`
    )
  })

  it('should prompt for project name', () => {
    expect(output).toContain('Project name:')
  })

  it('should display the selected template', () => {
    expect(output).toContain('Remix')
  })

  it('should provide instructions to visit the project', () => {
    expect(output).toContain('visit your project')
    expect(output).toContain('private registry')
    expect(output).toContain('NODE_AUTH_TOKEN')
    expect(output).toContain('bun install')
    expect(output).toContain('bun run dev')
  })

  it('should not contain any errors', () => {
    expect(output).not.toContain('Error:')
  })

  it('should indicate successful project creation', () => {
    expect(output).toContain(`Done! created a new project`)
  })

  it('should display the project name', () => {
    expect(output).toContain(`cd ${projectName}`)
  })

  it('should not contain any git errors', () => {
    expect(output).not.toContain('fatal: not a git repository')
  })
})

describe('create-thestralui CLI with --template flag', () => {
  const projectName = 'remix-project'
  let projectPath: string
  let output: string

  beforeAll(async () => {
    projectPath = path.join(tempDir, projectName)
    output = await runCli(
      [projectName, '--template', 'remix', '--skip-install'],
      [],
      'test-ref'
    )
  })

  it('should create the project directory', () => {
    expect(fs.existsSync(projectPath)).toBe(true)
  })

  it('should skip the template picker step', () => {
    expect(output).not.toContain('Pick a template:')
  })

  it('should create essential files for Remix project', () => {
    essentialFiles.forEach((file) => {
      expect(fs.existsSync(path.join(projectPath, file))).toBe(true)
    })
    expect(
      readManifest(path.join(projectPath, 'package.json')).dependencies.thestralui
    ).toBe('npm:@thestralui/thestralui@^99.0.1')
    expect(fs.readFileSync(path.join(projectPath, 'fixture-ref.txt'), 'utf8')).toBe(
      'test-ref\n'
    )
  })

  it('should indicate successful project creation', () => {
    expect(output).toContain(`Done! created a new project`)
    expect(output).toContain(`cd ${projectName}`)
  })

  it('should not contain any errors', () => {
    expect(output).not.toContain('Error:')
  })
})

it('scaffolds Expo and Next with a local design workspace and released library versions', async () => {
  const name = 'client-app'
  const output = await runCli([name, '--template', 'expo-next', '--skip-install'])
  const project = path.join(tempDir, name)
  expect(output).toContain('bun run dev:next')
  expect(output).toContain('bun run dev:expo')
  const manifest = readManifest(path.join(project, 'package.json'))
  expect(manifest.name).toBe(name)
  expect(manifest.devDependencies['@thestralui/eslint-plugin']).toBe(
    readManifest(path.join(root, workspaceManifests.eslintPlugin)).version
  )
  for (const app of ['expo', 'next']) {
    expect(
      readManifest(path.join(project, 'apps', app, 'package.json')).dependencies[
        '@starter/design'
      ]
    ).toBe('workspace:*')
  }
  const version = readManifest(path.join(root, workspaceManifests.thestralui)).version
  const next = readManifest(path.join(project, 'apps/next/package.json'))
  expect(next.dependencies.thestralui).toBe(`npm:@thestralui/thestralui@${version}`)
  expect(next.dependencies).not.toHaveProperty('thestralui/styling')
  expect(
    fs.readFileSync(path.join(project, 'apps/next/app/layout.tsx'), 'utf8')
  ).toContain("import 'thestralui/reset.css'")
  const design = readManifest(path.join(project, 'packages/design/package.json'))
  expect(design.dependencies.thestralui).toBe(`npm:@thestralui/thestralui@${version}`)
  expect(design.dependencies).not.toHaveProperty('thestralui/presets/v6')
  expect(
    fs.readFileSync(path.join(project, 'packages/design/config.ts'), 'utf8')
  ).toContain("from 'thestralui/presets/v6'")
  expect(fs.readFileSync(path.join(project, '.npmrc'), 'utf8')).toContain(
    `\${NODE_AUTH_TOKEN}`
  )
  for (const file of [
    ...Object.values(manifest.patchedDependencies),
    '.maestro/smoke.yaml',
    '.github/workflows/ci.yml',
  ]) {
    expect(fs.existsSync(path.join(project, String(file)))).toBe(true)
  }
})

it('generates an app from the exact release recorded in the installed CLI', () => {
  const release = '4.0.0-beta.17'
  const checkout = path.dirname(cliPath)
  const cli = readManifest(path.join(checkout, 'package.json'))
  fs.mkdirSync(path.join(tempDir, 'package'))
  for (const asset of cli.files) {
    fs.cpSync(path.join(checkout, asset), path.join(tempDir, 'package', asset), {
      recursive: true,
    })
  }
  const file = path.join(tempDir, 'package/package.json')
  const ref = execFileSync('git', ['rev-parse', 'test-ref'], {
    cwd: source,
    encoding: 'utf8',
  }).trim()
  fs.writeFileSync(
    file,
    JSON.stringify({ ...cli, version: release, releaseSourceCommit: ref })
  )
  execFileSync(
    process.execPath,
    [
      path.join(tempDir, 'package/run.js'),
      'published-app',
      '--template',
      'remix',
      '--skip-install',
    ],
    {
      cwd: tempDir,
      env: {
        ...process.env,
        NODE_PATH: path.join(root, 'node_modules'),
        THESTRALUI_STARTER_SOURCE: '',
        THESTRALUI_STARTER_REF: '',
        GIT_ALLOW_PROTOCOL: 'file',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: `url.${source}.insteadOf`,
        GIT_CONFIG_VALUE_0: 'https://github.com/roopism/thestralUI.git',
      },
    }
  )
  const project = path.join(tempDir, 'published-app')
  const manifest = readManifest(path.join(project, 'package.json'))
  expect(fs.readFileSync(path.join(project, 'fixture-ref.txt'), 'utf8')).toBe(
    'test-ref\n'
  )
  expect(fs.readFileSync(path.join(project, '.npmrc'), 'utf8')).toContain(
    `\${NODE_AUTH_TOKEN}`
  )
  expect(manifest.dependencies.thestralui).toBe(`npm:@thestralui/thestralui@${release}`)
  expect(manifest.dependencies).not.toHaveProperty('thestralui/presets/v6')
  expect(fs.readFileSync(path.join(project, 'thestralui.config.ts'), 'utf8')).toContain(
    "from 'thestralui/presets/v6'"
  )
  expect(manifest.devDependencies['@thestralui/vite-plugin']).toBe(release)
})
