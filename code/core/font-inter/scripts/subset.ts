import { join } from 'node:path'
import { subset } from '../subset'

const characters = {
  en: {
    minimal: `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-=_+{}[]|\\/.,<>;:'"\``,
  },
}

const base = [
  'Regular',
  'Italic',
  'Thin',
  'ExtraLight',
  'Light',
  'Medium',
  'SemiBold',
  'Bold',
  'ExtraBold',
  'Black',
].map((f) => `Inter-${f}`)
const italics = base.slice(2).map((b) => `${b}Italic`)

const inputFiles = [...base, ...italics].map((f) => join('full', `${f}.woff2`))

await subset({
  inputFiles,
  outputDir: 'woff2',
  targetFormat: 'woff2',
  characters: characters.en.minimal,
})
