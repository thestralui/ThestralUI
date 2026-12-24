import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fingerprint } from '../../scripts/lib/exceptions'
import { proveGateRejection, runFixtureGate } from './self-test'

test('a11y-lint rejects seeded JSX, form labels and inline waivers in a source export', async () => {
  const root = await mkdtemp(join(tmpdir(), 'a11y-lint-fixture-'))
  async function put(path: string, source: string) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), source)
  }
  try {
    await mkdir(join(root, 'ci/probes'), { recursive: true })
    await symlink(
      join(import.meta.dir, 'a11y-lint.gate.ts'),
      join(root, 'ci/probes/a11y-lint.gate.ts')
    )
    const library = 'code/ui/test/src/Photo.tsx'
    const fixture = 'code/test-app/src/Email.tsx'
    const docs = 'docs/reference/email.mdx'
    const scan = () => runFixtureGate(root, ['a11y-lint'])
    await put(library, 'export const Photo = () => <img alt="Profile" src="me.png" />')
    await put(fixture, 'export const Email = () => <Input aria-label="Email" />')
    await put(
      docs,
      [
        '# Email',
        '```tsx',
        "import { Input, Label } from 'thestralui'",
        '// Siblings in a documentation example',
        '<Label htmlFor="email">Email</Label>',
        '<Input id="email" />',
        '```',
      ].join('\n')
    )
    await put('code/ui/test/src/Photo.native.tsx', 'export const Photo = () => <img />')
    const clean = scan()
    expect(clean.status, clean.output).toBe(0)

    await put(
      library,
      '// oxlint-disable-next-line jsx-a11y/alt-text\nexport const Photo = () => <>🐴<img src="me.png" /></>'
    )
    await put(fixture, '/* eslint-disable */\nexport const Email = () => <Input />')
    await put(
      'code/test-app/src/Links.tsx',
      'export const Links = () => <><a href="/docs">click here</a><a href="/docs">learn more</a></>'
    )
    await put(docs, ['# Email', '```tsx', '<TextArea />', '```'].join('\n'))
    const seeded = scan()
    expect(seeded.status, seeded.output).toBe(1)
    proveGateRejection('a11y-lint', clean, seeded, /Photo\.tsx:2 \[jsx-a11y\/alt-text\]/)
    expect(seeded.output).toContain(library + ':2 [jsx-a11y/alt-text]')
    expect(seeded.output).toContain(library + ':1 [a11y-inline-disable]')
    expect(seeded.output).toContain(fixture + ':2 [local/form-control-has-label]')
    expect(seeded.output).toContain(fixture + ':1 [a11y-inline-disable]')
    expect(seeded.output).toContain(docs + ':3 [local/form-control-has-label]')
    expect(seeded.output).not.toContain('Photo.native')
    for (const label of ['click here', 'learn more']) {
      expect(seeded.output).toContain(
        fingerprint(
          {
            path: 'code/test-app/src/Links.tsx',
            rule: 'jsx-a11y/anchor-ambiguous-text',
            snippet: 'Links\n<a href="/docs">' + label + '</a>',
          },
          1
        )
      )
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 30_000)
