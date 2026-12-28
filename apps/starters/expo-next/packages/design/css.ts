import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { config } from './config'

const file = new URL('./thestralui.generated.css', import.meta.url)
const css = config.getCSS()
if (!css.trim()) throw new Error('The design config generated empty CSS.')

if (process.argv.includes('--check')) {
  if (!existsSync(file) || readFileSync(file, 'utf8') !== css) {
    throw new Error('Generated design CSS is missing or stale. Run bun run generate:css.')
  }
} else {
  writeFileSync(file, css)
}
