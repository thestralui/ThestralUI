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
const root = join(import.meta.dirname, '../../../code/core')
if (target === 'props') {
  writeFileSync(join(output ?? join(root, 'dom/src'), 'props.ts'), generateProps())
} else if (target === 'html') {
  const dom = output ?? join(root, 'web/src/dom')
  writeFileSync(join(dom, 'domEventProps.native.ts'), generateDomEventPropsNative())
  writeFileSync(join(dom, 'htmlHosts.ts'), generateHtmlHosts())
  writeFileSync(join(dom, 'html.tsx'), generateHtml())
  writeFileSync(join(dom, 'html.native.tsx'), generateHtmlNative())
  writeFileSync(join(dom, 'htmlReset.ts'), generateHtmlReset())
  writeFileSync(join(dom, 'standaloneHtml.ts'), generateStandaloneHtml())
} else {
  throw Error('Expected html or props')
}
