import { appendFile, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Gate } from './run'
import { buildArtifacts } from './packaging-artifacts'
import { installConsumer } from './pkg-integrity/install'
import { nativeCases, prepareNative, runNative } from './pkg-integrity/native'
import { buildWeb, prepareWeb, verifyWebScreens, webCases } from './pkg-integrity/web'

async function appendEvidence(title: string, json: string) {
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      `\n<details><summary>${title}</summary>\n\n` +
        '```json\n' +
        json +
        '\n```\n</details>\n'
    )
}

export default {
  name: 'packaging',
  description:
    'Verify public package contents, reproducible clean builds and locked web and native consumer renders.',
  async run() {
    const root = process.cwd()
    const tmp = await mkdtemp(join(tmpdir(), 'thestralui-packaging-'))
    try {
      const output = join(tmp, 'artifacts')
      const { tarballs, violations, notes } = await buildArtifacts(root, output)
      await appendEvidence(
        'Packed artifact provenance',
        await readFile(join(output, 'provenance.json'), 'utf8')
      )
      async function install<C extends { id: string; packed: readonly string[] }>(
        variant: C,
        prepare: (root: string, cwd: string, variant: C) => Promise<void>
      ) {
        const cwd = join(tmp, variant.id)
        await mkdir(cwd)
        await prepare(root, cwd, variant)
        const result = await installConsumer(
          root,
          cwd,
          variant.id,
          variant.packed,
          tarballs
        )
        violations.push(...result.violations)
        notes.push(`${variant.id} installed ${result.count} verified candidate archives`)
        return cwd
      }
      const outputs: string[] = []
      for (const variant of webCases) {
        const cwd = await install(variant, prepareWeb)
        const output = join(tmp, variant.id + '-site')
        await rename(buildWeb(cwd, variant), output)
        outputs.push(output)
        await rm(cwd, { recursive: true, force: true })
      }
      for (const variant of nativeCases) {
        const cwd = await install(variant, prepareNative)
        runNative(cwd, variant)
        await rm(cwd, { recursive: true, force: true })
      }
      await appendEvidence(
        'Completed package and consumer checks before browser interaction',
        JSON.stringify({ notes, violations }, null, 2)
      )
      await verifyWebScreens(outputs)
      return { violations, notes }
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  },
} satisfies Gate
