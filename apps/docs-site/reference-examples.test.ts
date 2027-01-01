import { expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript-api'

function reference(name: string, version?: string) {
  const directory = join(import.meta.dir, '../../docs/reference/components', name)
  if (version) return readFileSync(join(directory, version + '.mdx'), 'utf8')
  const [latest] = readdirSync(directory)
    .filter((file) => file.endsWith('.mdx'))
    .sort((a, b) => Bun.semver.order(b.slice(0, -4), a.slice(0, -4)))
  return readFileSync(join(directory, latest), 'utf8')
}

// Check complete examples as separate consumer modules, using the published
// declarations. The docs renderer treats fenced code as plain text.
test('reference examples compile against the public packages', () => {
  const examples = new Map<string, string>()
  for (const [name, heading] of [
    ['accordion', 'Anatomy'],
    ['alert', 'Usage'],
    ['aspect-ratio', 'Usage with Image'],
    ['badge', 'Usage'],
    ['breadcrumbs', 'Usage'],
    ['chip', 'Group selection and removal'],
    ['empty', 'Usage'],
    ['fast-list', 'Usage'],
    ['kbd', 'Usage'],
    ['skeleton', 'Usage'],
    ['card', 'Anatomy'],
    ['checkbox', 'Headless usage'],
    ['switch', 'Headless usage'],
    ['group', 'Separators'],
    ['group', 'Disabled'],
    ['group', 'Option 2'],
    ['label', 'Usage'],
    ['message-catalog', 'Usage'],
    ['portal', 'Manual context re-propagation'],
    ['menu', 'Menu.ItemIcon'],
    ['context-menu', 'ContextMenu.ItemIcon'],
    ['surface', 'Reusing facets'],
    ['radio-group', 'Headless usage'],
    ['stacks', 'Fuller example'],
    ['tabs', 'Headless usage'],
    ['text', 'Text'],
    ['toggle-group', 'Usage'],
    ['toggle-group', 'Native rendering'],
    ['toggle-group', 'useToggleGroupItem'],
  ]) {
    const section = reference(name).split(
      new RegExp('^#{2,3} ' + heading + '\\b', 'm')
    )[1]
    const code = section?.split(/^#{2,3} /m)[0].match(/```tsx\n([\s\S]*?)\n```/)?.[1]
    if (!code) throw new Error(`Missing example for ${name} / ${heading}`)
    examples.set(join(import.meta.dir, `${name}-${heading}.tsx`), code)
  }
  const options: ts.CompilerOptions = {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    types: ['react', 'react-dom'],
  }
  const host = ts.createCompilerHost(options)
  const read = host.readFile.bind(host)
  host.readFile = (path) => examples.get(path) ?? read(path)
  const program = ts.createProgram([...examples.keys()], options, host)
  const errors = ts.getPreEmitDiagnostics(program)
  expect(ts.formatDiagnostics(errors, host)).toBe('')
}, 60000)

function core(name: string) {
  return readFileSync(
    join(import.meta.dir, '../../docs/reference/core', name + '.mdx'),
    'utf8'
  )
}

function props(page: string, heading: string, version?: string) {
  const section = reference(page, version)
    .split('\n### ' + heading + '\n')[1]
    ?.split('\n### ')[0]
  if (!section) throw new Error('Missing reference section ' + heading)
  return [...section.matchAll(/name: '([^']+)'/g)].map((match) => match[1])
}

test('accordion and group examples supply the required item structure', () => {
  const anatomy = reference('accordion').split('## Anatomy\n')[1]?.split('\n## ')[0]
  expect(anatomy).toMatch(
    /<Accordion type="single"[^>]*>\s*<Accordion.Item value="[^"]+">/
  )
  const group = reference('group')
  expect(group).toMatch(/<XGroup disabled>\s*<XGroup.Item>\s*<Button>/)
  expect(group).toMatch(/<YGroup role="list">\s*<YGroup.Item>\s*<ListItem/)
  expect(group).toContain('useGroupItem(children.props, forcePlacement)')
})

test('examples distinguish themed imports from the base components', () => {
  expect(reference('card')).toMatch(
    /import \{ Card \} from 'thestralui'\s+export default[^]*<Card size=/
  )
  expect(reference('card')).not.toContain("name: 'unstyled'")
  expect(reference('card').split('### Card.Background')[1]).not.toMatch(/onHover(In|Out)/)
  expect(reference('text')).toContain("import { Text } from 'thestralui/styling'")
  for (const name of ['group', 'label', 'progress']) {
    expect(reference(name)).not.toContain("name: 'unstyled'")
  }
})

test('headless switches and checkboxes explain functional state updates', () => {
  for (const name of ['switch', 'checkbox']) {
    expect(reference(name)).toContain('setChecked: React.Dispatch<React.SetStateAction<')
  }
  expect(reference('switch')).toMatch(
    /second argument[^]*onCheckedChange[^]*does not control/
  )
})

test('headless DOM controls bind press, selection, and trigger lifetime', () => {
  const radio = reference('radio-group')
  expect(radio).toMatch(/<Slot \{\.\.\.frameAttrs\}>\s*<button/)
  expect(radio).not.toContain('as unknown as')
  const tabs = reference('tabs')
  expect(tabs).not.toMatch(/getTabProps|getContentProps|contextValue/)
  expect(tabs).toContain('onClick={onPress}')
  expect(tabs).toMatch(/registerTrigger\(\)\s*return unregisterTrigger/)
  expect(tabs.match(/selectedValue: tabs.value/g)).toHaveLength(2)
  expect(tabs).toContain('onChange: tabs.setValue')
  expect(props('tabs', 'Tabs')).not.toContain('loop')
  expect(props('tabs', 'Tabs.List')).toContain('loop')
  expect(tabs).toMatch(/unstyled[^]*caption styles still apply/)
})

test('label, field and input references describe how native forms differ', () => {
  const label = reference('label')
  expect(label).toContain("import { Input, Label } from 'thestralui'")
  expect(label).toContain(
    'The [UI kit](/docs/intro/installation/) includes `Input` and `Label`.'
  )
  expect(label).not.toMatch(/^npm install thestralui$/m)
  expect(label).not.toContain('@thestralui/label')
  const installation = readFileSync(
    join(import.meta.dir, '../../docs/reference/intro/installation.mdx'),
    'utf8'
  )
  expect(installation).toMatch(
    /^npm install --save-exact thestralui@npm:@thestralui\/thestralui$/m
  )
  expect(label).toContain('import `Label` from `thestralui/label`')
  expect(label).toMatch(/name: 'htmlFor',\s*type: 'string',\s*required: false/)
  expect(label).not.toMatch(/<Label [^>]*aria-(required|invalid)/)
  expect(label).toContain('on the label do not announce')
  expect(reference('field')).toContain('Explicit validation still runs the validator')
  const input = reference('new-inputs')
  expect(input).toMatch(/number-pad.*positive integer.*step.*decimal-pad/)
  expect(input).toMatch(/onChange[^]*onInput[^]*target.value[^]*type/)
  expect(input).toMatch(/onCopy.*onCut.*onPaste.*web-only/)
})

test('outside and autofocus callbacks use change details', () => {
  const dialog = reference('dialog')
  expect(dialog).toMatch(/onPointerDownOutside=\{\(details\) => \{\s*details.cancel\(\)/)
  expect(dialog).not.toContain('event.preventDefault()')
  const focus = reference('focus-scope')
  for (const phase of ['Mount', 'Unmount']) {
    expect(focus).toMatch(new RegExp('on' + phase + 'AutoFocus[^}]*details.cancel\\(\\)'))
  }
  for (const page of ['menu', 'context-menu']) {
    for (const [event, details] of Object.entries({
      onCloseAutoFocus: 'ThestralUIChangeEventDetails<"focus-out", Event>',
      onEscapeKeyDown:
        'ThestralUIChangeEventDetails<"escape-key", KeyboardEvent<Element>>',
      onPointerDownOutside: 'PointerDownOutsideDetails',
      onInteractOutside: 'InteractOutsideDetails',
    })) {
      expect(reference(page)).toMatch(
        new RegExp(event + '[^}]*details: ' + details + '[^}]*details.cancel\\(\\)')
      )
    }
  }
})

test('overlay options belong to the parts that consume them', () => {
  // The v2 reference still documents the two options that moved off Content.
  {
    const content = props('dialog', 'Dialog.Content', '2.0.0')
    expect(content).toContain('forceMount')
    expect(content).toContain('disableOutsidePointerEvents')
  }
  const content = props('dialog', 'Dialog.Content')
  expect(content).not.toContain('forceMount')
  expect(content).not.toContain('disableOutsidePointerEvents')
  expect(content).not.toContain('trapFocus')
  expect(content).not.toContain('branches')
  expect(reference('dialog')).toMatch(
    /disableOutsidePointerEvents[^}]*ignored on Content[^}]*Set modal on Dialog/
  )
  expect(reference('dialog')).toContain('root `modal` option determines')
  expect(props('dialog', 'Dialog.Portal')).toContain('forceMount')
  const tooltip = props('tooltip', 'Tooltip')
  expect(tooltip).not.toContain('modal')
  expect(tooltip).not.toContain('defaultOpen')
  expect(tooltip).toContain('open')
  expect(reference('tooltip')).toContain('Uncontrolled tooltips start closed')
  expect(reference('portal')).toContain('<Theme name={themeName}>')
  expect(reference('adapt')).toContain('render duplicate copies without a diagnostic')
  expect(reference('message-catalog')).toMatch(
    /<MessageProvider[^]*<Dialog>[^]*<Dialog.Close[^]*<\/Dialog>/
  )
})

test('platform-specific instructions identify native host limitations', () => {
  const removeScroll = readFileSync(
    join(import.meta.dir, '../../docs/components/public/remove-scroll/contract.md'),
    'utf8'
  )
  const contract = JSON.parse(removeScroll.split('---')[1])
  expect(contract.platforms).toEqual(['native', 'web'])
  expect(contract.scrollLockPlatforms).toEqual(['web'])
  expect(removeScroll).toContain('On iOS and Android it renders its children unchanged')
  expect(reference('glass')).toMatch(/Android[^]*opaque Material card/)
  expect(reference('glass')).not.toContain('Expo Blur samples')
  expect(reference('glass')).toContain('does not sample or blur this backdrop')
  expect(reference('sheet')).toContain('missing host reports a native control failure')
  for (const page of ['menu', 'context-menu']) {
    expect(reference(page)).toContain('Expo UI adapter omits item subtitles')
  }
})

test('list item guidance follows the frame and generated label recipes', () => {
  const list = reference('list-item')
  expect(list).toContain('Numeric token keys do not select a sizing recipe')
  expect(list).toContain('Set `minHeight` separately')
  expect(list).toMatch(/Disables pointer events and applies disabled text/)
  expect(list).toContain('Generated labels inherit')
  expect(list.match(/FunctionComponent<\{ color\?: any; size\?: any; \}>/g)).toHaveLength(
    2
  )
  expect(list).not.toContain('React.ComponentType<')
})

test('shape, separator and facet examples use the effective style keys', () => {
  const shapes = reference('shapes')
  expect(shapes).toContain('circular={false}` leaves that radius in place')
  expect(props('shapes', 'Square')).toContain('transparent')
  expect(reference('separator')).toMatch(
    /borderBottomWidth.*horizontal.*borderRightWidth.*vertical/
  )
  expect(reference('surface')).toContain(
    'variants: { ...otherFacets, roundedFacet: rounded }'
  )
})

test('native toast setup assigns Burnt to iOS and Material messages to Android', () => {
  for (const section of [
    reference('toast').split('### Native toasts')[1],
    core('native').split('### Toast')[1],
  ]) {
    const setup = section.split(/^###? /m)[0]
    expect(setup).toMatch(/On Android,[^#]*Material Snackbar/)
    expect(setup).toContain('Android does not require Burnt')
    expect(setup).toMatch(
      /On iOS,[^#]*import \{ setupBurnt \} from 'thestralui\/native'\s+setupBurnt\(\)/
    )
  }
})

test('custom toast and toggle content uses the required providers and text hosts', () => {
  const toast = reference('toast')
  expect(toast).toMatch(/<Toast.List\s+renderItem=[^]*?<Toast.Item[^]*?<Toast.Close/)
  expect(toast).not.toMatch(/<Toast.Item[^>]+>\s*\{\(\{/)
  const toggles = reference('toggle-group')
  expect(toggles).not.toMatch(/<ToggleGroup.Item\b[^>]*>\s*[A-Za-z]/)
  expect(toggles).toMatch(
    /<ToggleGroup type="single">\s*<ToggleGroup.Item[^>]+>\s*<CustomLabel>/
  )
})

test('theme and token references distinguish modifier and lookup syntax', () => {
  const theme = core('theme')
  expect(theme).toContain('single theme name without underscores')
  expect(theme).toContain(
    'opacity suffixes such as `background/50` on the consuming style prop'
  )
  const helpers = core('exports')
  expect(helpers).not.toMatch(/getToken(Value)?\('size\.small'\)/)
  expect(helpers).toContain("getTokenValue('small', 'size')")
  expect(core('tokens')).toContain('stringifies numeric values on native')
  expect(helpers).toContain('getVariableValue')
})
