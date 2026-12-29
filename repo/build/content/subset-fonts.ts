/// <reference path="./subset-font.d.ts" />

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import subsetFont from 'subset-font'

const characters = `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-=_+{}[]|\\/.,<>;:'"\``
const family = process.argv[2]
if (family !== 'inter' && family !== 'cherry-bomb') {
  throw new Error('Choose a font family (inter or cherry-bomb)')
}

const root = join(import.meta.dirname, '../../../packages/content/fonts', family)
const sources = join(root, 'sources')
const files = join(root, 'files')
const extension = family === 'inter' ? '.woff2' : '.ttf'
const inputs = (await readdir(sources)).filter((name) => name.endsWith(extension))
if (!inputs.length) throw new Error('No font sources in ' + sources)

await mkdir(files, { recursive: true })
for (const input of inputs) {
  const font = await readFile(join(sources, input))
  const subset = await subsetFont(font, characters, { targetFormat: 'woff2' })
  await writeFile(join(files, parse(input).name + '.woff2'), subset)
}
