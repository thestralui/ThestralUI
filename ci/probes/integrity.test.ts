import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compare } from '../../repo/ci/lib/exceptions'
import { proveGateRejection, runFixtureGate } from './self-test'
import source from './source-integrity.gate'
import packed, { inspectPackedArchive } from './packed-integrity.gate'

const sample = 'A'.repeat(40)
const synthetic: Record<string, string> = {
  'private-key': '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----',
  github: 'ghp_' + sample,
  openai: 'sk-proj-' + sample,
  'aws-id': 'ASIA' + sample.slice(0, 16),
  'aws-secret': 'aws_secret = "' + sample + '"',
  jwt: ['ey' + sample, 'ey' + sample, sample].join('.'),
  npm: 'npm_' + sample.slice(0, 36),
  gitlab: 'glpat-' + sample,
  slack: 'xoxb-' + sample,
  'slack-webhook': 'hooks.slack.com/services/' + sample + '/BBBB',
  stripe: 'sk_live_' + sample,
  google: 'AIza' + sample.slice(0, 35),
  pypi: 'pypi-AgEIcHlwaS5vcmc' + sample.repeat(2),
  sendgrid: 'SG.' + sample.slice(0, 22) + '.' + sample + 'AAA',
  docker: 'dckr_pat_' + sample,
  shopify: 'shpat_' + sample.slice(0, 32),
  huggingface: 'hf_' + sample,
  'npm-auth': '_authToken' + '="fixture-auth-value"',
  entropy: 'apiKey = "' + 'abcdefghijklm0123456789' + '"',
}

async function fixture(
  gate: typeof source | typeof packed,
  inspect: (root: string) => Promise<void>
) {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-integrity-test-'))
  try {
    const dir = join(root, 'ci/probes')
    await mkdir(dir, { recursive: true })
    await symlink(
      join(import.meta.dir, gate.name + '.gate.ts'),
      join(dir, gate.name + '.gate.ts')
    )
    const pkg = join(root, 'packages/example')
    await mkdir(pkg, { recursive: true })
    await writeFile(
      join(pkg, 'package.json'),
      JSON.stringify({ name: 'example', version: '1.0.0' })
    )
    await writeFile(join(pkg, 'ok.ts'), 'export const ok = true\n')
    const clean = await gate.run(root)
    expect(compare(clean.violations, { entries: [] }).new).toEqual([])
    const before = runFixtureGate(root, [gate.name])
    await inspect(root)
    const rejected = runFixtureGate(root, [gate.name])
    expect(rejected.status, rejected.output).toBe(1)
    expect(rejected.output).toContain('FAIL ' + gate.name)
    expect(rejected.output).toContain(
      gate.name === 'packed-integrity' ? '[absolute-source-map]' : '[secret-entropy]'
    )
    proveGateRejection(
      gate.name,
      before,
      rejected,
      gate.name === 'packed-integrity' ? /\[absolute-source-map\]/ : /\[secret-entropy\]/
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('S-28 / P-52 detect every provider, high entropy and private names without logging secrets', async () => {
  await fixture(source, async (root) => {
    await writeFile(
      join(root, 'packages/example/candidates.bin'),
      Buffer.from('\0' + Object.values(synthetic).join('\n'))
    )
    for (const path of ['.env.staging', '.envrc', 'id_ed25519', 'id_rsa', 'sample.p12'])
      await writeFile(join(root, path), '')
    await writeFile(
      join(root, 'packages/example/required.test.ts'),
      "describe.only('one', () => {})\nit['skip']('two', () => {})"
    )
    const diff = compare((await source.run(root)).violations, { entries: [] })
    const rules = diff.new.map((finding) => finding.rule)
    for (const rule of Object.keys(synthetic)) expect(rules).toContain('secret-' + rule)
    expect(diff.new.filter((finding) => finding.rule === 'private-file')).toHaveLength(5)
    expect(diff.new.filter((finding) => finding.rule === 'test-modifier')).toHaveLength(2)
    for (const token of Object.values(synthetic))
      expect(JSON.stringify(diff)).not.toContain(token)
  })
})

test('S-29 / P-52 inspect the actual pack, its inline and indexed maps and cached archive members', async () => {
  await fixture(packed, async (root) => {
    const pkg = join(root, 'packages/example')
    const fixtures = join(pkg, 'fixtures')
    await mkdir(fixtures)
    await writeFile(join(fixtures, 'sample.ts'), '')
    await writeFile(join(pkg, 'index.spec.js'), synthetic.github)
    const winMap = {
      version: 3,
      sources: ['C:\\build\\index.ts'],
      names: [],
      mappings: '',
    }
    await writeFile(
      join(pkg, 'inline.js'),
      '//# sourceMappingURL=data:application/json;base64,' +
        Buffer.from(JSON.stringify(winMap)).toString('base64')
    )
    await writeFile(
      join(pkg, 'index.map'),
      JSON.stringify({
        sections: [{ map: { version: 3, sourceRoot: '/build', sources: ['index.ts'] } }],
      })
    )
    await Bun.Archive.write(
      join(root, 'cached.tgz'),
      {
        'package/package.json': '{}',
        'other/unexpected.txt': 'fixture',
        'package/.env.local': '',
      },
      { compress: 'gzip' }
    )
    const diff = compare((await packed.run(root)).violations, { entries: [] })
    const diagnostics = diff.new
      .map((finding) => `${finding.path} [${finding.rule}] ${finding.message ?? ''}`)
      .join('\n')
    for (const diagnostic of [
      'fixtures/sample.ts',
      'index.spec.js',
      'other/unexpected.txt',
      'cached.tgz/.env.local',
      '[secret-github]',
      'inline.js [absolute-source-map]',
      'index.map [absolute-source-map]',
    ])
      expect(diagnostics).toContain(diagnostic)
    expect(JSON.stringify(diff)).not.toContain(synthetic.github)
  })
})

test('the packed gate scans each member of the pinned release declaration bundle', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-release-declarations-'))
  const name = 'devtools/cli/tests/package-migration/release/release-declarations.tar.gz'
  const archive = join(root, name)
  try {
    await mkdir(join(root, 'devtools/cli/tests/package-migration/release'), {
      recursive: true,
    })
    await Bun.Archive.write(
      archive,
      {
        'node_modules/widget/package.json': '{"name":"widget","version":"1.0.0"}',
        'node_modules/widget/types/index.d.ts': 'export interface Widget {}',
      },
      { compress: 'gzip' }
    )
    const pin = {
      declarationsSha256: Bun.CryptoHasher.hash(
        'sha256',
        await Bun.file(archive).arrayBuffer(),
        'hex'
      ),
      packages: { widget: { version: '1.0.0' } },
    }
    await writeFile(
      join(root, 'devtools/cli/tests/package-migration/release/releases.json'),
      JSON.stringify(pin)
    )
    expect(await inspectPackedArchive(archive, name)).toEqual([])
    await Bun.Archive.write(
      archive,
      { 'node_modules/widget/package.json': '{}' },
      { compress: 'gzip' }
    )
    await expect(inspectPackedArchive(archive, name)).rejects.toThrow('digest mismatch')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
