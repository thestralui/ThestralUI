import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { createRef, type ComponentType, type ReactElement } from 'react'
import * as ui from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import * as renderList from '../../packages/integrations/rendering/legend-list/src/list'

const config = ui.createThestralUI(getDefaultThestralUIConfig())
const {
  Accordion,
  AlertDialog,
  Avatar,
  Checkbox,
  Collapsible,
  Dialog,
  Field,
  Form,
  Popover,
  Progress,
  RadioGroup,
  Select,
  Sheet,
  Slider,
  Switch,
  Tabs,
  Toast,
  ToggleGroup,
  Tooltip,
} = ui
const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
const toast = { id: 'host-contract', title: 'Saved', duration: Infinity }

type Wrapper = (child: ReactElement) => ReactElement
type HostCase = {
  name: string
  component: ComponentType<Record<string, unknown>>
  selector: string
  wrap: Wrapper
  props: Record<string, unknown>
}
const cases: HostCase[] = []

function resolve(name: string) {
  let result: unknown = name === 'LinearGradient' ? { LinearGradient } : ui
  for (const part of name.split('.')) result = (result as Record<string, unknown>)[part]
  if (!result) throw new Error('Unknown public component ' + name)
  return result as HostCase['component']
}

function hosts(
  names: string,
  selector = 'div',
  wrap: Wrapper = (child) => child,
  props: Record<string, unknown> = {}
) {
  for (const name of names.split(' '))
    cases.push({ name, component: resolve(name), selector, wrap, props })
}

hosts(
  'View XStack YStack ZStack ContentContainer ResponsiveGrid Square Circle Surface Separator ScrollView'
)
hosts('KeyboardAvoidingView')
hosts('Alert', 'div[role="status"]', undefined, { title: 'Saved' })
hosts('AspectRatio')
hosts('Badge', 'span[role="status"]', undefined, { count: 3 })
hosts('Breadcrumbs', 'nav', undefined, { items: [{ label: 'Home' }] })
hosts('Chip', 'button[aria-pressed="false"]', undefined, {
  children: 'Travel',
  onRemove: () => {},
})
hosts('TagGroup Empty', 'div[role="group"]')
hosts('Empty.Icon', 'div[aria-hidden="true"]')
hosts('Empty.Title', 'h2')
hosts('Empty.Description', 'p')
hosts('Empty.Actions')
hosts('Kbd', 'kbd', undefined, { keys: 'K' })
hosts('Skeleton', 'div[role="progressbar"]')
hosts('Card Card.Header Card.Footer Card.Background CardHeader CardFooter')
hosts('Glass Glass.Group')
hosts('GlassButton', 'button')
hosts('Avatar AvatarFrame AvatarFallbackFrame Group XGroup GroupFrame')
hosts('Field FieldFrame FieldItemFrame ProgressFrame ProgressIndicatorFrame')
hosts('SliderFrame SliderTrackFrame SliderActiveFrame SliderThumbFrame SwitchThumbFrame')
hosts('CheckboxIndicatorFrame RadioGroupIndicatorFrame CollapsibleContentFrame')
hosts(
  'DialogContentFrame DialogOverlayFrame DialogPortalFrame PopperContentFrame PopperArrowFrame'
)
hosts('SelectGroupFrame SelectIndicatorFrame SelectItemFrame SelectItemIndicatorFrame')
hosts('SelectScrollButtonFrame SelectViewportFrame Select.Separator')
hosts('Tabs.Frame TabsContentFrame TabsListFrame TabsTabFrame')
hosts('H1', 'h1')
hosts('Heading', 'span[role="heading"]')
hosts('H2', 'h2')
hosts('H3', 'h3')
hosts('H4', 'h4')
hosts('H5', 'h5')
hosts('H6', 'h6')
hosts('Paragraph FieldDescriptionFrame', 'p')
hosts('Text SizableText Span Spacer VisuallyHidden EnsureFlexed Button.Text', 'span')
hosts(
  'ListItem.Title ListItem.Subtitle ListItem.Text ListItemSubtitle ListItemTitle ListItemText',
  'span'
)
hosts('SelectLabelFrame SelectValueFrame SelectItemTextFrame FieldErrorFrame', 'span')
hosts('Strong', 'strong')
hosts('Em', 'em')
hosts('Fieldset', 'fieldset')
hosts('Label LabelFrame FieldLabelFrame', 'label')
hosts('Anchor', 'a', undefined, { href: '#host' })
hosts('LinearGradient', 'div', undefined, { colors: ['#000', '#fff'] })
hosts('Group.Item', 'button', (child) => <ui.Group>{child}</ui.Group>, {
  children: <ui.Button>Action</ui.Button>,
})
hosts('Image', 'img', undefined, { src: pixel })
hosts('Avatar.Image', 'img', (child) => <Avatar>{child}</Avatar>, { src: pixel })
hosts('Avatar.Fallback', 'div', (child) => <Avatar>{child}</Avatar>)
hosts(
  'Button Button.Frame CollapsibleTriggerFrame RadioGroupItemFrame SelectTriggerFrame',
  'button'
)
hosts('ListItem ListItem.Frame ListItemFrame', 'li')
hosts('Form FormFrame', 'form')
hosts('Form.Trigger', 'div[role="button"]', (child) => <Form>{child}</Form>)
hosts('Input', 'input')
hosts('TextArea', 'textarea')
hosts('Spinner Progress', 'div[role="progressbar"]')
hosts('Progress.Indicator', 'div', (child) => <Progress value={50}>{child}</Progress>)
hosts('Field.Label', 'label', (child) => <Field>{child}</Field>)
hosts('Field.Description', 'p', (child) => <Field>{child}</Field>)
hosts('Field.Error', 'span', (child) => <Field invalid>{child}</Field>, { match: true })
hosts('Field.Item', 'div', (child) => <Field>{child}</Field>)
hosts('Accordion', 'div', undefined, { type: 'single' })
const accordion: Wrapper = (child) => (
  <Accordion type="single" defaultValue="one">
    {child}
  </Accordion>
)
const accordionItem: Wrapper = (child) =>
  accordion(<Accordion.Item value="one">{child}</Accordion.Item>)
hosts('Accordion.Item', 'div', accordion, { value: 'one' })
hosts('Accordion.Header', 'h1', accordionItem)
hosts('Accordion.Trigger', 'button', accordionItem)
hosts('Accordion.Content Accordion.HeightAnimator', 'div', accordionItem)
hosts('Collapsible')
hosts('Collapsible.Trigger', 'button', (child) => <Collapsible>{child}</Collapsible>)
hosts('Collapsible.Content', 'div', (child) => <Collapsible open>{child}</Collapsible>)
hosts('Checkbox', 'button[role="checkbox"]')
hosts('Checkbox', 'input[type="checkbox"]', undefined, { native: 'web' })
hosts('Checkbox.Indicator', 'div', (child) => <Checkbox checked>{child}</Checkbox>)
hosts('Switch', 'button[role="switch"]')
hosts('Switch.Frame', 'button')
hosts('Switch.Thumb', 'div', (child) => <Switch>{child}</Switch>)
hosts('RadioGroup', 'div[role="radiogroup"]')
hosts(
  'RadioGroup.Item',
  'button[role="radio"]',
  (child) => <RadioGroup>{child}</RadioGroup>,
  { value: 'one' }
)
hosts('RadioGroup.Indicator', 'div', (child) => (
  <RadioGroup value="one">
    <RadioGroup.Item value="one">{child}</RadioGroup.Item>
  </RadioGroup>
))
hosts('ToggleGroup', 'div', undefined, { type: 'single' })
hosts(
  'ToggleGroup.Item',
  'button',
  (child) => <ToggleGroup type="single">{child}</ToggleGroup>,
  { value: 'one' }
)
hosts('Tabs')
hosts('Tabs.List', 'div[role="tablist"]', (child) => <Tabs>{child}</Tabs>)
hosts(
  'Tabs.Tab',
  'div[role="tab"]',
  (child) => (
    <Tabs>
      <Tabs.List>{child}</Tabs.List>
    </Tabs>
  ),
  { value: 'one' }
)
hosts(
  'Tabs.Content',
  'div[role="tabpanel"]',
  (child) => <Tabs value="one">{child}</Tabs>,
  { value: 'one' }
)
hosts('Slider')
hosts('Slider.Track Slider.TrackActive Track Range', 'div', (child) => (
  <Slider defaultValue={[50]}>{child}</Slider>
))
hosts(
  'Slider.Thumb Thumb',
  'div[role="slider"]',
  (child) => <Slider defaultValue={[50]}>{child}</Slider>,
  { index: 0 }
)

const dialog: Wrapper = (child) => <Dialog open>{child}</Dialog>
const alert: Wrapper = (child) => <AlertDialog open>{child}</AlertDialog>
hosts('Dialog.Trigger', 'button', dialog)
hosts('Dialog.Close', 'button', dialog)
hosts('Dialog.Title', 'h2', dialog)
hosts('Dialog.Description', 'p', dialog)
hosts('Dialog.Content', 'div[role="dialog"]', dialog)
hosts('Dialog.Overlay Dialog.Portal', 'div', dialog)
hosts('AlertDialog.Trigger AlertDialog.Action', 'button', alert)
hosts('AlertDialog.Title', 'h2', alert)
hosts('AlertDialog.Description', 'p', alert)
hosts('AlertDialog.Content', 'div[role="alertdialog"]', alert)
hosts('AlertDialog.Overlay AlertDialog.Portal', 'div', alert)
hosts('AlertDialog.Cancel AlertDialog.Destructive', 'button', (child) =>
  alert(<AlertDialog.Content>{child}</AlertDialog.Content>)
)
const popover: Wrapper = (child) => <Popover open>{child}</Popover>
hosts('Popover.Trigger', 'div', popover, { children: 'Open' })
hosts(
  'Popover.Anchor Popover.Content Popover.Close Popover.Arrow Popover.ScrollView',
  'div',
  popover
)
const tooltip: Wrapper = (child) => <Tooltip open>{child}</Tooltip>
hosts('Tooltip.Anchor Tooltip.Arrow Tooltip.Content', 'div', tooltip)
hosts('Tooltip.Trigger', 'div', tooltip, { children: 'Help' })
hosts('PopperAnchor PopperArrow PopperContent', 'div', (child) => (
  <ui.Popper>{child}</ui.Popper>
))

const select: Wrapper = (child) => (
  <Select value="one" open>
    {child}
  </Select>
)
hosts('Select.Trigger', 'button[role="combobox"]', select)
hosts('Select.Icon', 'div', select)
hosts('Select.Value', 'span', select)
hosts('Select.Group', 'div[role="group"]', select)
hosts('Select.Group', 'select', (child) => <Select native="web">{child}</Select>)
hosts('Select.Label', 'div', (child) => select(<Select.Group>{child}</Select.Group>))
hosts('Select.Viewport', 'div[role="listbox"]', (child) =>
  select(<Select.Content>{child}</Select.Content>)
)
hosts('Select.Item', 'div[role="option"]', select, { value: 'one' })
const selectItem: Wrapper = (child) =>
  select(<Select.Item value="one">{child}</Select.Item>)
hosts('Select.ItemText', 'span', selectItem, { children: 'One' })
hosts('Select.ItemIndicator', 'div', selectItem)
hosts('Select.Indicator', 'div', (child) =>
  select(
    <Select.Viewport>
      <Select.Item value="one">One</Select.Item>
      {child}
    </Select.Viewport>
  )
)
hosts('Select.ScrollUpButton Select.ScrollDownButton', 'div', select)

const sheet: Wrapper = (child) => (
  <Sheet open snapPoints={[50]}>
    {child}
  </Sheet>
)
hosts(
  'Sheet.Container Sheet.Background Sheet.Handle Sheet.Overlay Sheet.ScrollView',
  'div',
  sheet
)
hosts('Sheet.SectionRail', 'div', sheet, {
  sections: [{ id: 'one' }],
  renderItem: () => <ui.Text>Section</ui.Text>,
  renderSection: () => <ui.Text>Content</ui.Text>,
  navigationLabel: 'Sections',
  contentLabel: 'Contents',
  railWidth: 96,
})
hosts('Toast.Item', 'div[role="status"]', (child) => <Toast>{child}</Toast>, {
  toast,
  index: 0,
})
const toastItem: Wrapper = (child) => (
  <Toast>
    <Toast.Item toast={toast} index={0}>
      {child}
    </Toast.Item>
  </Toast>
)
hosts('Toast.Close Toast.Action', 'button', toastItem)
hosts('Toast.Title Toast.Description', 'span', toastItem)
hosts('Toast.Viewport', 'div', (child) => <Toast>{child}</Toast>)

for (const [name, Menu] of [
  ['Menu', ui.Menu],
  ['ContextMenu', ui.ContextMenu],
] as const) {
  const menu: Wrapper = (child) => <Menu open>{child}</Menu>
  const content: Wrapper = (child) => menu(<Menu.Content>{child}</Menu.Content>)
  hosts(name + '.Trigger', name === 'Menu' ? 'div' : 'span', menu)
  hosts(name + '.Content', 'div[role="menu"]', menu)
  for (const slot of ['Group', 'Separator', 'RadioGroup', 'Arrow', 'ItemIcon'])
    hosts(name + '.' + slot, 'div', content)
  for (const slot of ['ItemTitle', 'ItemSubtitle'])
    hosts(name + '.' + slot, 'span', content)
  hosts(name + '.ItemImage', 'img', content, { src: pixel })
  hosts(name + '.Label', 'span', content)
  hosts(name + '.Item', 'div[role="menuitem"]', content)
  hosts(name + '.CheckboxItem', 'div[role="menuitemcheckbox"]', content)
  hosts(
    name + '.RadioItem',
    'div[role="menuitemradio"]',
    (child) => content(<Menu.RadioGroup value="one">{child}</Menu.RadioGroup>),
    { value: 'one' }
  )
  hosts(name + '.ItemIndicator', 'span', (child) =>
    content(<Menu.CheckboxItem checked>{child}</Menu.CheckboxItem>)
  )
  hosts(name + '.SubTrigger', 'div[role="menuitem"]', (child) =>
    content(<Menu.Sub>{child}</Menu.Sub>)
  )
  hosts(name + '.SubContent', 'div[role="menu"]', (child) =>
    content(<Menu.Sub open>{child}</Menu.Sub>)
  )
}
hosts('Menu.TriggerGroup Menu.ScrollView')

// The provider-only roots, render callbacks, and imperative APIs have no public host ref.
const noHost = [
  'FastList',
  'Adapt AdaptCapabilities Adapt.Contents AdaptParent AdaptPortalContents ProvideAdaptContext',
  'ClientOnly Animate AnimatePresence PresenceChild ResetPresence Configuration FontLanguage Theme ThemeUpdate MessageProvider ThestralUIProvider',
  'AlertDialog Dialog Dialog.FocusScope DialogWarningProvider DialogProvider',
  'Menu Menu.Root Menu.Portal Menu.Sub ContextMenu ContextMenu.Root ContextMenu.Portal ContextMenu.Sub ContextMenu.Preview',
  'Popover Popover.FocusScope PopoverContextProvider Popper PopperPositionContext PopperProvider PopperProviderFast PopperProviderSlow',
  'Select Select.Content Select.FocusScope SelectProvider ForwardSelectContext SelectItemParentProvider SelectItemContextProvider',
  'Sheet Sheet.Controlled SheetController Toast Toast.Icon Toast.List Tooltip TooltipGroup TooltipSimple',
  'Button.Icon ListItem.Apply ListItem.Icon TabsProvider FormProvider Portal PortalHost PortalItem PortalProvider',
]
  .join(' ')
  .split(' ')
  .map(resolve)

function componentEntries(object: object) {
  return Object.entries(object).filter(
    ([key, val]) =>
      /^[A-Z]/.test(key) &&
      (typeof val === 'function' ||
        val?.$$typeof === Symbol.for('react.forward_ref') ||
        val?.$$typeof === Symbol.for('react.memo'))
  )
}
test('every public web component and compound slot is classified', () => {
  const known = new Set<unknown>([...cases.map((c) => c.component), ...noHost])
  const missing: string[] = []
  for (const [name, value] of componentEntries(ui)) {
    if (!known.has(value)) missing.push(name)
    for (const [slot, part] of componentEntries(value))
      if (!known.has(part)) missing.push(name + '.' + slot)
  }
  expect(missing).toEqual([])
})

async function assertHost({
  name,
  component: Component,
  selector,
  wrap,
  props,
}: HostCase) {
  const ref = createRef<HTMLElement>()
  const rendered = render(
    <ui.ThestralUIProvider config={config} defaultTheme="light">
      {wrap(
        <Component
          {...props}
          ref={ref}
          className="caller-host"
          aria-label="Caller label"
          data-contract-host={name}
          gap={6}
        />
      )}
    </ui.ThestralUIProvider>
  )
  try {
    if (name === 'Toast.Viewport')
      act(() => {
        ui.toast('Host contract', { id: toast.id, duration: Infinity })
      })
    await act(async () => {})
    if (name === 'Select.Indicator') await waitFor(() => expect(ref.current).toBeTruthy())
    const matches = document.querySelectorAll('[data-contract-host="' + name + '"]')
    expect(
      matches.length,
      name + ' must forward data attributes to exactly one host'
    ).toBe(1)
    const host = matches[0]
    expect(
      host.matches(selector),
      name +
        ' expected ' +
        selector +
        ', got ' +
        host.tagName +
        ' role=' +
        host.getAttribute('role')
    ).toBe(true)
    expect(ref.current === host, name + ' must forward its ref to the marked host').toBe(
      true
    )
    expect(host.classList.contains('caller-host'), name + ' lost className').toBe(true)
    if (name === 'Kbd') {
      // The keycap hides its glyph from readers and renders the spoken label as text.
      const spoken = rendered.getByText('Caller label')
      expect(spoken.closest('kbd')).toBe(host)
      expect(spoken.closest('[aria-hidden="true"]')).toBeNull()
      expect(rendered.getByText('K').getAttribute('aria-hidden')).toBe('true')
    } else {
      expect(host.getAttribute('aria-label')).toBe('Caller label')
    }
    expect(host.hasAttribute('gap'), name + ' leaked gap').toBe(false)
  } finally {
    rendered.unmount()
    if (name === 'Toast.Viewport') ui.toast.dismiss(toast.id)
  }
  expect(ref.current, name + ' must detach the public ref').toBeNull()
}

// jsdom supplies no Web Animations API or layout observers.
beforeAll(() => {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', Observer)
  vi.stubGlobal('IntersectionObserver', Observer)
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => ({ cancel() {} }),
  })
})
afterAll(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(Element.prototype, 'animate')
})

test.each(cases)('$name forwards to $selector and detaches on unmount', assertHost)

test('FastList separates its imperative ref from the labelled scroll host and detaches both', () => {
  const list = createRef<ui.FastListRef>()
  const scroll = createRef<HTMLElement | { getScrollableNode(): HTMLElement | null }>()
  const view = render(
    <ui.ThestralUIProvider config={config}>
      <ui.FastList
        ref={list}
        refScrollView={scroll}
        renderList={renderList}
        accessibilityLabel="Results"
        data={['One']}
        renderItem={({ item }) => <ui.Text>{item}</ui.Text>}
        style={{ height: 100 }}
      />
    </ui.ThestralUIProvider>
  )
  try {
    const region = view.getByRole('region', { name: 'Results' })
    const host =
      scroll.current instanceof HTMLElement
        ? scroll.current
        : scroll.current?.getScrollableNode()
    expect(host).toBe(region)
    expect(list.current).not.toBe(host)
    expect(list.current?.scrollToIndex).toBeTypeOf('function')
    expect(list.current?.scrollToOffset).toBeTypeOf('function')
  } finally {
    view.unmount()
  }
  expect(list.current).toBeNull()
  expect(scroll.current).toBeNull()
})

test('the Surface mobile option leaves web facets and markup unchanged', () => {
  const panel = (native: boolean) => (
    <ui.ThestralUIProvider config={config} defaultTheme="light">
      <ui.Surface native={native} filled rounded elevated testID="panel" />
    </ui.ThestralUIProvider>
  )
  const page = render(panel(false))
  try {
    const initial = page.getByTestId('panel').outerHTML
    page.rerender(panel(true))
    expect(page.getByTestId('panel').outerHTML).toBe(initial)
  } finally {
    page.unmount()
  }
})

test('the HTML checkbox uses the referenced label and excludes indicator children', () => {
  const view = render(
    <ui.ThestralUIProvider config={config} defaultTheme="light">
      <span id="notifications">Notifications</span>
      <Checkbox native="web" labelledBy="notifications" checked>
        <Checkbox.Indicator>Checked</Checkbox.Indicator>
      </Checkbox>
    </ui.ThestralUIProvider>
  )
  try {
    const input = view.getByRole('checkbox', { name: 'Notifications' })
    expect(input.tagName).toBe('INPUT')
    expect(input.childNodes).toHaveLength(0)
  } finally {
    view.unmount()
  }
})

test('the HTML checkbox exposes mixed state and submits its owner’s accepted value', () => {
  const change = vi.fn()
  const form = (checked: boolean | 'indeterminate') => (
    <ui.ThestralUIProvider config={config} defaultTheme="light">
      <form>
        <Checkbox
          native="web"
          name="alerts"
          value="daily"
          checked={checked}
          onCheckedChange={change}
          aria-label="Alerts"
        >
          <Checkbox.Indicator />
        </Checkbox>
      </form>
    </ui.ThestralUIProvider>
  )
  const rendered = render(form('indeterminate'))
  try {
    const input = rendered.getByRole('checkbox', { name: 'Alerts' }) as HTMLInputElement
    expect(input.tabIndex).toBe(0)
    expect(input.indeterminate).toBe(true)
    fireEvent.click(input)
    expect(change.mock.calls).toEqual([[true]])
    expect(input.indeterminate).toBe(true)
    expect(new FormData(input.form!).get('alerts')).toBeNull()
    rendered.rerender(form(true))
    expect(input.indeterminate).toBe(false)
    expect(new FormData(input.form!).get('alerts')).toBe('daily')
  } finally {
    rendered.unmount()
  }
})

test('self-test rejects a component that sends the ref to a wrapper', async () => {
  const BrokenHost: HostCase['component'] = ({ ref, gap: _gap, ...props }) => (
    <div ref={ref as React.Ref<HTMLDivElement>}>
      <button type="button" {...props} />
    </div>
  )
  await expect(
    assertHost({
      name: 'broken',
      component: BrokenHost,
      selector: 'button',
      wrap: (child) => child,
      props: {},
    })
  ).rejects.toThrow('must forward its ref to the marked host')
})

test('the gradient paints below unpositioned children inside its own stacking context', () => {
  const page = render(
    <ui.ThestralUIProvider config={config}>
      <LinearGradient testID="gradient" colors={['#f00', '#000']}>
        <ui.Text>Showtimes</ui.Text>
      </LinearGradient>
    </ui.ThestralUIProvider>
  )
  const frame = page.getByTestId('gradient')
  expect(getComputedStyle(frame).isolation).toBe('isolate')
  expect(getComputedStyle(frame.firstElementChild!).zIndex).toBe('-1')
})
