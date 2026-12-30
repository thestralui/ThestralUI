import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import ts from 'typescript-ast'

const root = resolve(import.meta.dirname, '../../..')
const guide = readFileSync(
  join(root, 'docs/reference/guides/native-nav-theme.mdx'),
  'utf8'
)
const snippets = [...guide.matchAll(/^```(tsx?)[^\n]*\n([\s\S]+?)^```$/gm)]
if (snippets.length !== 7) throw Error('Expected all seven navigation guide examples')

const design = readFileSync(
  join(root, 'docs/reference/guides/design-per-platform.mdx'),
  'utf8'
)
const designSnippets = [...design.matchAll(/^```(tsx?)[^\n]*\n([\s\S]+?)^```$/gm)]
if (designSnippets.length !== 3) throw Error('Expected all three design guide examples')

// Give each layout its own module. Supply only the screen components and
// config normally supplied by the application. All library imports are real.
const files = new Map<string, string>([
  [
    join(import.meta.dirname, 'screens.tsx'),
    'export function HomeScreen() { return null }\nexport { HomeScreen as DetailsScreen, HomeScreen as SavedScreen }',
  ],
  [
    join(import.meta.dirname, '../thestralui.config.ts'),
    `
    import { createThestralUI } from 'thestralui'
    import { defaultConfig } from 'thestralui/presets/v6'
    export default createThestralUI(defaultConfig)
  `,
  ],
])
for (const [index, [, extension, source]] of [...snippets, ...designSnippets].entries()) {
  files.set(join(import.meta.dirname, `example-${index + 1}.${extension}`), source)
}
const options: ts.CompilerOptions = {
  module: ts.ModuleKind.Preserve,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  target: ts.ScriptTarget.ES2022,
  types: ['react', 'node'],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
}
const host = ts.createCompilerHost(options)
const { fileExists, readFile } = host
host.fileExists = (file) => files.has(file) || fileExists(file)
host.readFile = (file) => files.get(file) ?? readFile(file)
const program = ts.createProgram([...files.keys()], options, host)
const errors = ts.getPreEmitDiagnostics(program)
if (errors.length) {
  throw Error(ts.formatDiagnosticsWithColorAndContext(errors, host))
}
console.info(
  `Compiled ${snippets.length} navigation and ${designSnippets.length} design examples`
)
