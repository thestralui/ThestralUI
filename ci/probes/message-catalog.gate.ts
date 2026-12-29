import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'

const directory = 'packages/ui/src/behaviors/messages'
// Public IDs and interpolation arguments have to survive edits to the English source too.
const required: Record<string, string[]> = {
  'dialog.close': [],
  'select.valueSeparator': [],
  'slider.minimum': [],
  'slider.maximum': [],
  'slider.value': ['{index}', '{total}'],
  'toast.close': [],
  'toast.region': [],
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

async function readCatalog(file: string): Promise<Record<string, unknown>> {
  const { default: catalog } = await import(pathToFileURL(resolve(directory, file)).href)
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
    throw Error(`${directory}/${file} must export a message catalog`)
  }
  return catalog
}

export default {
  name: 'message-catalog',
  description: 'Check library message IDs, translations and named placeholders.',
  async run() {
    const english = await readCatalog('en.ts')
    const expected = { ...required }
    for (const [key, text] of Object.entries(english)) {
      if (!Object.hasOwn(expected, key) && typeof text === 'string') {
        expected[key] = placeholders(text)
      }
    }
    const files = (await readdir(directory)).filter((file) => file.endsWith('.ts')).sort()
    const violations: Violation[] = []
    for (const file of files) {
      const catalog = file === 'en.ts' ? english : await readCatalog(file)
      const path = `${directory}/${file}`
      for (const [key, params] of Object.entries(expected)) {
        const text = catalog[key]
        if (typeof text !== 'string' || !text.trim()) {
          violations.push({ path, rule: 'missing-message', snippet: key })
        } else if (placeholders(text).join() !== params.join()) {
          violations.push({ path, rule: 'message-placeholders', snippet: key })
        }
      }
      for (const key of Object.keys(catalog)) {
        if (!Object.hasOwn(expected, key)) {
          violations.push({ path, rule: 'unexpected-message', snippet: key })
        }
      }
    }
    return {
      violations,
      notes: [`${Object.keys(expected).length} messages across ${files.length} catalogs`],
    }
  },
} satisfies Gate
