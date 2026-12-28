import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { auditComponents, installConsumer } from './install'

test('a packed install rejects nested registry substitutions', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'packed-install-test-'))
  try {
    const cwd = join(tmp, 'app')
    const source = join(tmp, 'package')
    await mkdir(cwd)
    await mkdir(source)
    await writeFile(
      join(cwd, '.npmrc'),
      'offline=true\nignore-scripts=true\nregistry=https://registry.invalid/\n@thestralui:registry=https://registry.invalid/\n'
    )
    const pack = async (name: string, version: string) => {
      await writeFile(
        join(source, 'package.json'),
        JSON.stringify({ name, version, license: 'MIT', main: 'index.js' })
      )
      await writeFile(join(source, 'index.js'), 'module.exports = {}\n')
      const archive = join(tmp, name.replaceAll('/', '-') + '.tgz')
      execFileSync('tar', ['-czf', archive, 'package'], { cwd: tmp })
      return archive
    }
    const candidate = await pack('@thestralui/example', '1.0.0')
    const react = await pack('react', '19.0.0')
    const manifest = {
      name: 'consumer-test',
      version: '1.0.0',
      private: true,
      dependencies: { react: '19.0.0' },
    }
    const lock = {
      name: manifest.name,
      version: manifest.version,
      lockfileVersion: 3,
      packages: {
        '': manifest,
        'node_modules/react': {
          version: '19.0.0',
          resolved: 'file:../react.tgz',
          license: 'MIT',
          integrity:
            'sha512-' +
            createHash('sha512')
              .update(await readFile(react))
              .digest('base64'),
        },
      },
    }
    const writeFixture = async () => {
      await writeFile(join(cwd, 'package.json'), JSON.stringify(manifest))
      await writeFile(join(cwd, 'package-lock.json'), JSON.stringify(lock))
    }
    const run = () =>
      installConsumer(
        process.cwd(),
        cwd,
        'fixture',
        ['@thestralui/example'],
        new Map([['@thestralui/example', candidate]])
      )
    await writeFixture()
    expect(await run()).toEqual({ count: 1, violations: [] })
    Object.assign(lock.packages, {
      'node_modules/react/node_modules/@thestralui/example': {
        version: '1.0.0',
        resolved: 'https://registry.npmjs.org/@thestralui/example/-/example-1.0.0.tgz',
      },
    })
    await writeFixture()
    await expect(run()).rejects.toThrow('must resolve to its exact candidate archive')
  } finally {
    await rm(tmp, { force: true, recursive: true })
  }
}, 30000)

test('first-party packages are licensed by the owner; their digest is still required', () => {
  const findings = auditComponents(
    [{ name: 'core', group: '@thestralui', version: '1.0.0' }],
    'fixture'
  )
  expect(findings.map((f) => f.rule)).toEqual(['consumer-sbom-digest'])
})

test('SBOM rejects a missing digest and an unreviewed license', () => {
  const findings = auditComponents(
    [{ name: 'seed', version: '1.0.0', licenses: [{ license: { id: 'UNLICENSED' } }] }],
    'fixture'
  )
  expect(findings.map((f) => f.rule)).toEqual([
    'consumer-sbom-digest',
    'consumer-license',
  ])
})

test('SBOM keeps reviewed choices across versions and rejects new or changed alternatives', () => {
  const inspect = (name: string, expression: string, version = '9.9.9') =>
    auditComponents(
      [
        {
          name,
          version,
          licenses: [{ expression }],
          hashes: [{ alg: 'SHA-512', content: 'a'.repeat(128) }],
        },
      ],
      'native-min'
    )
  expect(inspect('type-fest', '(MIT OR CC0-1.0)')).toEqual([])
  expect(inspect('fb-dotslash', 'Apache-2.0 OR MIT')).toEqual([])
  expect(inspect('node-forge', '(BSD-3-Clause OR GPL-2.0)')).toEqual([])
  expect(inspect('new-package', 'MIT OR Apache-2.0')).toHaveLength(1)
  expect(inspect('type-fest', 'ISC OR CC0-1.0')).toHaveLength(1)
  expect(inspect('type-fest', '(MIT AND GPL-3.0-only) OR ISC')).toHaveLength(1)
  expect(inspect('caniuse-lite', 'CC-BY-4.0')).toEqual([])
  expect(inspect('other-data', 'CC-BY-4.0')).toHaveLength(1)
})

test('SBOM limits unmodified tools to the host fixture outside the candidate graph', () => {
  const hashes = [{ alg: 'SHA-512', content: 'e'.repeat(128) }]
  const component = (name: string, expression: string) => ({
    name,
    version: '1.0.0',
    'bom-ref': name,
    hashes,
    licenses: [{ expression }],
    externalReferences: [
      {
        type: 'distribution',
        url:
          'https://registry.npmjs.org/' +
          name +
          '/-/' +
          name.split('/').at(-1) +
          '-1.0.0.tgz',
      },
    ],
  })
  const candidate = component('@thestralui/fixture', 'MIT')
  const bridge = component('bridge', 'MIT')
  for (const [id, tool] of [
    ['vite-max', component('lightningcss', 'MPL-2.0')],
    ['next-min', component('@img/sharp-libvips-linux-x64', 'LGPL-3.0-or-later')],
  ] as const) {
    const components = [candidate, bridge, tool]
    const dependencies = [
      { ref: candidate.name, dependsOn: [bridge.name] },
      { ref: bridge.name, dependsOn: [] as string[] },
      { ref: tool.name, dependsOn: [] as string[] },
    ]
    expect(auditComponents(components, id, dependencies)).toEqual([])
    expect(auditComponents(components, id)).toHaveLength(1)
    expect(auditComponents(components, 'native-max', dependencies)).toHaveLength(1)
    const modified = {
      ...tool,
      externalReferences: [{ type: 'distribution', url: 'file:fork.tgz' }],
    }
    expect(auditComponents([candidate, bridge, modified], id, dependencies)).toHaveLength(
      1
    )
    dependencies[1].dependsOn.push(tool.name)
    expect(auditComponents(components, id, dependencies)).toMatchObject([
      { rule: 'consumer-license' },
    ])
    expect(() => auditComponents(components, id, dependencies.slice(0, 2))).toThrow(
      'Incomplete runtime dependency graph'
    )
  }
})

test('SBOM recovers legacy MIT metadata only on the exact reviewed archive', async () => {
  const locked = JSON.parse(
    await readFile(
      join(import.meta.dir, '../../../../tests/consumers/web/locks/next-min.json'),
      'utf8'
    )
  )
  const { integrity, version } = locked.packages['node_modules/busboy']
  const content = Buffer.from(integrity.slice(7), 'base64').toString('hex')
  const component = { name: 'busboy', version, hashes: [{ alg: 'SHA-512', content }] }
  expect(auditComponents([component], 'next-min')).toEqual([])
  expect(auditComponents([{ ...component, version: '1.6.1' }], 'next-min')).toHaveLength(
    1
  )
  expect(
    auditComponents(
      [{ ...component, licenses: [{ expression: 'GPL-3.0-only' }] }],
      'next-min'
    )
  ).toHaveLength(1)
  component.hashes[0].content = '0'.repeat(128)
  expect(auditComponents([component], 'next-min')).toHaveLength(1)
})
