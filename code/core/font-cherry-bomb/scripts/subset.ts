import { join } from 'node:path'
import { subset } from '../subset'

const characters = {
  en: {
    minimal: `0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-=_+{}[]|\\/.,<>;:'"\``,
  },
}

const inputFiles = [join('files', `cherry-bomb.ttf`)]

await subset({
  inputFiles,
  outputDir: 'files',
  targetFormat: 'woff2',
  characters: characters.en.minimal,
})
