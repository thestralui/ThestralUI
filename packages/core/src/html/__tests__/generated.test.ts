/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, onTestFinished, test } from 'vitest'

import { ATTRIBUTES } from '../tables/attributes'
import { TAGS, TAG_NAMES } from '../tables/tags'

const ui = join(import.meta.dirname, '../../../../../packages/ui/src/styling/html')
const web = join(import.meta.dirname, '../../../../thestralui/src/setup/dom')

function generate(target: 'props' | 'html') {
  const dir = mkdtempSync(join(tmpdir(), 'thestralui-generated-'))
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }))
  execFileSync('bun', ['run', 'generate:' + target, dir], {
    cwd: join(import.meta.dirname, '../../../../../devtools/compiler'),
  })
  return (file: string) => readFileSync(join(dir, file), 'utf8')
}

/**
 * `props.ts` is generated from the tables and checked in, so it can be read
 * and its declarations shipped without a build step. That only holds if the
 * checked-in copy is what the tables currently produce.
 */
describe('the generated prop interfaces', () => {
  test('are what the tables produce right now', () => {
    const checkedIn = readFileSync(join(ui, 'props.ts'), 'utf8')
    expect(generate('props')('props.ts')).toBe(checkedIn)
  })

  test('have a type for every tag that accepts the prop', () => {
    for (const [name, row] of Object.entries(ATTRIBUTES)) {
      // the frontend supplies style, and children's type comes from the content model
      if (row.group === 'frontend' || name === 'children') continue
      const tags = row.tags === '*' ? TAG_NAMES : row.tags
      for (const tag of tags) {
        expect(row.perTag?.[tag]?.type ?? row.type, `${name} on <${tag}>`).toBeTruthy()
      }
    }
  })

  test('narrow a prop only on tags that accept it', () => {
    for (const [name, row] of Object.entries(ATTRIBUTES)) {
      for (const tag of Object.keys(row.perTag ?? {})) {
        expect(
          row.tags === '*' || row.tags.includes(tag as never),
          `${name} on <${tag}>`
        ).toBe(true)
      }
    }
  })

  test('reject children on exactly the tags whose content model is void', () => {
    const noChildren = TAG_NAMES.filter((tag) => TAGS[tag].content === 'void')
    expect(noChildren).toEqual(['br', 'hr', 'img', 'input', 'textarea'])
  })
})

/**
 * `html` is generated in the UI ring for the same reason `props.ts` is
 * generated here: reading the tag tables at runtime would put `@thestralui/core/html` in
 * the web runtime graph of every app that imports `html`.
 */
describe('the generated html namespace', () => {
  const read = (name: string) =>
    readFileSync(
      join(name === 'htmlReset.ts' || name === 'standaloneHtml.ts' ? web : ui, name),
      'utf8'
    )

  test('is what the tables produce right now, on both platforms', () => {
    const generated = generate('html')
    for (const file of [
      'domEventProps.native.ts',
      'htmlHosts.ts',
      'html.tsx',
      'html.native.tsx',
      'htmlReset.ts',
      'standaloneHtml.ts',
    ]) {
      expect(generated(file), file).toBe(read(file))
    }
  })

  test('derives the reset selectors from the tag display table', () => {
    const reset = read('htmlReset.ts')
    expect(reset).toContain(':where(.is_DOM) { margin: 0; padding: 0; }')
    for (const [display, declaration] of [
      ['inline', 'text-decoration: none;'],
      ['inline-block', 'border-style: solid;'],
    ] as const) {
      const tags = TAG_NAMES.filter((tag) => TAGS[tag].display === display)
      expect(tags.length).toBeGreaterThan(0)
      expect(reset).toContain(
        `:where(${tags.map((tag) => `${tag}.is_DOM`).join(', ')}) { ${declaration} }`
      )
    }
  })

  test('covers every tag on both platforms', () => {
    for (const source of [read('html.tsx'), read('html.native.tsx')]) {
      const exported = source.slice(source.indexOf('export const html = {'))
      for (const tag of TAG_NAMES) expect(exported, tag).toContain(`\n  ${tag}`)
    }
  })

  test('reads the tables only at build time, never at runtime', () => {
    // a value import of @thestralui/core/html here is the thing this file exists to
    // avoid; type imports are erased and are fine
    for (const name of ['html.tsx', 'html.native.tsx']) {
      const entry = name.endsWith('.native.tsx') ? 'dom.native.ts' : 'dom.ts'
      for (const source of [
        read(name),
        readFileSync(join(web, '../../entries', entry), 'utf8'),
        read('standaloneHtml.ts'),
      ]) {
        const imports =
          source.match(
            /^import [^']*from '(?:@thestralui\/core\/html(?:\/tables\/[^']+)?|@thestralui\/ui\/styling\/html\/props|\.\/props)'/gm
          ) ?? []
        for (const line of imports) expect(line, name).toContain('import type')
      }
    }
  })
})
