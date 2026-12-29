import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  generateDomEventPropsNative,
  generateHtml,
  generateHtmlHosts,
  generateHtmlNative,
  generateHtmlReset,
  generateStandaloneHtml,
} from './generate-html'
import { generateProps } from './generate-props'

// The freshness tests use a private output directory so the same commands
// exercise the complete generators without overwriting the checked-in files.
const [target, output] = process.argv.slice(2)
const root = join(import.meta.dirname, '../../../..')
const ui = output ?? join(root, 'packages/ui/src/styling/html')
if (target === 'props') {
  writeFileSync(join(ui, 'props.ts'), generateProps())
} else if (target === 'html') {
  const web = output ?? join(root, 'packages/thestralui/src/setup/dom')
  writeFileSync(join(ui, 'domEventProps.native.ts'), generateDomEventPropsNative())
  writeFileSync(join(ui, 'htmlHosts.ts'), generateHtmlHosts())
  writeFileSync(join(ui, 'html.tsx'), generateHtml())
  writeFileSync(join(ui, 'html.native.tsx'), generateHtmlNative())
  writeFileSync(join(web, 'htmlReset.ts'), generateHtmlReset())
  writeFileSync(join(web, 'standaloneHtml.ts'), generateStandaloneHtml())
} else {
  throw Error('Expected html or props')
}
