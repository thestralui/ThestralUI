import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  cloneElement,
  createRef,
  useImperativeHandle,
  type ReactElement,
  type ReactNode,
} from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import * as UI from 'thestralui'
import { AdornedInput } from 'thestralui/unstyled'
import * as GlassEntry from 'thestralui/glass'
import * as SystemEntry from 'thestralui/glass/native'
import * as Drawn from 'thestralui/glass/same-style'
import {
  createExpoUIMenuAdapter,
  getBurnt,
  registerNativeMenuAdapter,
} from 'thestralui/native'
import {
  getNativeCapabilities,
  resolveControl,
  shouldRenderNativePlatform,
} from 'thestralui/styling'
import { beforeAll, describe, expect, test, vi } from 'vitest'

// Keep the ESM hosts and the CommonJS bridge on the same mobile platform.
const Platform = vi.hoisted(() => {
  const { Platform } = require('react-native')
  Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  Platform.Version = Platform.OS === 'android' ? 31 : 26
  return Platform
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  BackHandler: { addEventListener: () => ({ remove() {} }) },
  Platform,
  I18nManager: { isRTL: false },
  Switch: 'Switch',
  Modal: 'Modal',
}))

// This project resolves compiler declarations. The mobile declaration project
// verifies these extra exports under the actual react-native condition.
type GlassFamily = Pick<typeof Drawn, keyof typeof Drawn & Capitalize<string>>
const GlassKit = GlassEntry as typeof GlassEntry & GlassFamily
const System = SystemEntry as typeof SystemEntry & GlassFamily

type Phone = 'ios' | 'android'
type Look = 'native' | 'same-style'
type Design = Look | Partial<Record<Phone, Look>>
type Override = boolean | Phone | 'mobile' | (Phone | 'mobile')[]
type Example = ReactElement<{ native?: Override }>
type Fixture = {
  element: Example
  systemCount: (root: ReactTestInstance) => number
  defaultSystem: boolean
}

// Context value providers receive the already resolved boolean from their owner.
// All other typed roots, including named frames and unstyled exports, need a row.
type NativeExports<Entry> = {
  [K in keyof Entry & Capitalize<string>]: Entry[K] extends (
    props: infer P,
    ...rest: never[]
  ) => unknown
    ? string extends keyof P
      ? never
      : 'native' extends keyof P
        ? K
        : never
    : never
}[keyof Entry & Capitalize<string>]
type RequiredRows = Exclude<
  NativeExports<typeof UI> | NativeExports<typeof import('thestralui/unstyled')>,
  'DialogProvider' | 'PopoverContextProvider' | 'SelectProvider' | 'TabsProvider'
>

const base = getDefaultThestralUIConfig('native')
function configure(design?: Design) {
  return UI.createThestralUI(
    design === undefined
      ? base
      : {
          ...base,
          settings: { ...base.settings, design },
        }
  )
}

async function mount(
  element: ReactElement,
  design: Design | undefined,
  check: (root: ReactTestInstance) => void | Promise<void>
) {
  const config = configure(design)
  let tree: ReactTestRenderer | undefined
  try {
    await act(async () => {
      tree = create(
        <UI.ThestralUIProvider config={config} defaultTheme="light">
          {element}
        </UI.ThestralUIProvider>
      )
    })
    await check(tree!.root)
  } finally {
    await act(async () => tree?.unmount())
  }
}

function count(host: string | React.ElementType) {
  return (root: ReactTestInstance) => root.findAllByType(host as never).length
}

function control(
  element: Example,
  host: string | React.ElementType,
  defaultSystem = false
): Fixture {
  return { element, systemCount: count(host), defaultSystem }
}

function DrawnNotices() {
  const { toasts } = UI.useToasts()
  return toasts.length ? <UI.Text testID="notice">Saved</UI.Text> : null
}

function MenuView({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

function SheetView({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

function menu(Root: typeof UI.Menu | typeof UI.ContextMenu) {
  return (
    <Root>
      <Root.Trigger>
        <UI.View testID="open-menu" />
      </Root.Trigger>
      <Root.Content>
        <Root.Item key="archive">
          <Root.ItemTitle>Archive</Root.ItemTitle>
        </Root.Item>
      </Root.Content>
    </Root>
  )
}

const items = [{ id: 'archive', title: 'Archive', onPress() {} }]
const radio = <UI.RadioGroup.Item value="a" aria-label="A" />
const choices = (
  <>
    <UI.Select.Trigger>
      <UI.Select.Value />
    </UI.Select.Trigger>
    <UI.Select.Content>
      <UI.Select.Viewport>
        <UI.Select.Item value="a">
          <UI.Select.ItemText>A</UI.Select.ItemText>
        </UI.Select.Item>
      </UI.Select.Viewport>
    </UI.Select.Content>
  </>
)
const tabs = (
  <UI.Tabs.List>
    <UI.Tabs.Tab value="a">One</UI.Tabs.Tab>
    <UI.Tabs.Tab value="b">Two</UI.Tabs.Tab>
  </UI.Tabs.List>
)

function controls(android: boolean) {
  const input = android ? 'MaterialInputView' : 'SystemInputView'
  const disclosure = android ? 'MaterialListItemView' : 'SystemDisclosureView'
  const action = android ? 'MaterialActionView' : 'GlassButtonView'
  const dialog = android ? 'MaterialDialogView' : 'PresentationContentView'
  const tooltip = android ? 'MaterialTooltipView' : 'TooltipView'
  const tabHost = android ? 'MaterialTabsView' : 'SystemInputView'
  // UIKit has no Card. The system path paints a grouped section in a View.
  function card(element: Example): Fixture {
    return {
      element,
      defaultSystem: false,
      systemCount(root) {
        const selected = count(System.SystemCard)(root)
        expect(count('MaterialCardHost')(root)).toBe(android ? selected : 0)
        if (!android && selected) {
          const frame = root
            .findByType(System.SystemCard)
            .find((node) => typeof node.type === 'string')
          expect(JSON.stringify(frame.props.style)).toContain(
            'secondarySystemGroupedBackgroundColor'
          )
        }
        return selected
      },
    }
  }
  return {
    Accordion: control(
      <UI.Accordion type="single">
        <UI.Accordion.Item value="a">
          <UI.Accordion.Header>
            <UI.Accordion.Trigger>
              <UI.Text>More</UI.Text>
            </UI.Accordion.Trigger>
          </UI.Accordion.Header>
        </UI.Accordion.Item>
      </UI.Accordion>,
      disclosure
    ),
    AlertDialog: {
      element: (
        <UI.AlertDialog defaultOpen>
          <UI.AlertDialog.Content>
            <UI.AlertDialog.Title>Delete?</UI.AlertDialog.Title>
            <UI.AlertDialog.Action>Delete</UI.AlertDialog.Action>
          </UI.AlertDialog.Content>
        </UI.AlertDialog>
      ),
      systemCount: (root) => {
        expect(count(dialog)(root)).toBe(0)
        return presentAlert.mock.calls.length
      },
      defaultSystem: false,
    },
    Button: control(<UI.Button>Save</UI.Button>, action),
    Card: card(<UI.Card />),
    CardFrame: card(<UI.CardFrame />),
    Checkbox: control(<UI.Checkbox />, input),
    CheckboxFrame: control(<UI.CheckboxFrame />, input),
    Chip: control(<UI.Chip value="a">Saved</UI.Chip>, action),
    Collapsible: control(
      <UI.Collapsible>
        <UI.Collapsible.Trigger>
          <UI.Text>More</UI.Text>
        </UI.Collapsible.Trigger>
      </UI.Collapsible>,
      disclosure
    ),
    ContextMenu: control(menu(UI.ContextMenu), MenuView, true),
    Dialog: control(
      <UI.Dialog open>
        <UI.Dialog.Content aria-label="Details" />
      </UI.Dialog>,
      dialog
    ),
    AdornedInput: {
      element: (
        <AdornedInput
          placeholder="Distance"
          suffix="km"
          action={{ label: 'Clear', onPress: vi.fn() }}
        />
      ),
      defaultSystem: false,
      systemCount(root) {
        // Both looks keep one text editor. The adjacent action uses the selected host.
        expect(count('TextInput')(root)).toBe(1)
        return count(action)(root)
      },
    },
    Input: control(
      <UI.Input placeholder="Name" />,
      android ? 'MaterialTextFieldView' : input
    ),
    ListItem: control(
      <UI.ListItem title="Trip" />,
      android ? 'MaterialListItemView' : 'SystemListItemView'
    ),
    Menu: control(menu(UI.Menu), MenuView, true),
    Popover: control(
      <UI.Popover open anchorID="details">
        <UI.Popover.Content aria-label="Trip">
          <UI.View />
        </UI.Popover.Content>
      </UI.Popover>,
      dialog
    ),
    Progress: control(
      <UI.Progress value={40} />,
      android ? 'MaterialProgressView' : 'SystemProgressView'
    ),
    RadioGroup: control(<UI.RadioGroup>{radio}</UI.RadioGroup>, input),
    RadioGroupFrame: control(<UI.RadioGroupFrame>{radio}</UI.RadioGroupFrame>, input),
    Select: control(<UI.Select defaultValue="a">{choices}</UI.Select>, input),
    SelectRoot: control(<UI.SelectRoot defaultValue="a">{choices}</UI.SelectRoot>, input),
    Separator: control(<UI.Separator />, System.SystemSeparator),
    Sheet: control(
      <UI.Sheet defaultOpen>
        <UI.Sheet.Container />
      </UI.Sheet>,
      SheetView
    ),
    SheetRoot: control(
      <UI.SheetRoot defaultOpen>
        <UI.Sheet.Container />
      </UI.SheetRoot>,
      SheetView
    ),
    SheetControlled: control(
      <UI.SheetControlled defaultOpen>
        <UI.Sheet.Container />
      </UI.SheetControlled>,
      SheetView
    ),
    Slider: control(
      <UI.Slider defaultValue={[20]}>
        <UI.Slider.Thumb />
      </UI.Slider>,
      input
    ),
    Surface: card(<UI.Surface filled rounded />),
    Switch: control(<UI.Switch />, android ? input : 'Switch'),
    Tabs: control(<UI.Tabs defaultValue="a">{tabs}</UI.Tabs>, tabHost),
    TabsFrame: control(<UI.TabsFrame defaultValue="a">{tabs}</UI.TabsFrame>, tabHost),
    TextArea: {
      element: <UI.TextArea />,
      // Both paths mount a multiline editor. Only the drawn skin adds a border.
      systemCount(root) {
        const editor = root.findByType('TextInput' as never)
        const style = Object.assign({}, ...[editor.props.style].flat(Infinity))
        return Number(!style.borderWidth && !style.borderLeftWidth)
      },
      defaultSystem: false,
    },
    Toast: {
      element: (
        <UI.Toast toasterId="design">
          <DrawnNotices />
        </UI.Toast>
      ),
      systemCount(root) {
        const shown = showToast.mock.calls.length
        expect(
          root.findAll((n) => typeof n.type === 'string' && n.props.testID === 'notice')
        ).toHaveLength(1 - shown)
        return shown
      },
      defaultSystem: false,
    },
    ToggleGroup: control(
      <UI.ToggleGroup type="single">
        <UI.ToggleGroup.Item value="a">
          <UI.Text>One</UI.Text>
        </UI.ToggleGroup.Item>
        <UI.ToggleGroup.Item value="b">
          <UI.Text>Two</UI.Text>
        </UI.ToggleGroup.Item>
      </UI.ToggleGroup>,
      input
    ),
    Tooltip: control(
      <UI.Tooltip>
        <UI.Tooltip.Trigger>
          <UI.View />
        </UI.Tooltip.Trigger>
        <UI.Tooltip.Content>Trip</UI.Tooltip.Content>
      </UI.Tooltip>,
      tooltip,
      true
    ),
    TooltipSimple: control(
      <UI.TooltipSimple label="Trip">
        <UI.View />
      </UI.TooltipSimple>,
      tooltip,
      true
    ),
  } satisfies Record<Exclude<RequiredRows, 'Glass' | 'GlassButton'>, Fixture>
}

const presentAlert = vi.fn().mockResolvedValue({ action: null, values: {} })
const showToast = vi.fn(() => new Promise<string>(() => {}))

const glass = {
  Glass: <GlassKit.Glass />,
  'Glass.Group': <GlassKit.Glass.Group />,
  GlassButton: <GlassKit.GlassButton title="Save" />,
  GlassBackdrop: (
    <GlassKit.GlassBackdrop content={<UI.View />}>
      <UI.View />
    </GlassKit.GlassBackdrop>
  ),
  PullDownButton: <GlassKit.PullDownButton title="More" items={items} />,
  PopUpButton: (
    <GlassKit.PopUpButton
      value="a"
      options={[{ value: 'a', title: 'One' }]}
      onValueChange={() => {}}
    />
  ),
  ContextMenu: (
    <GlassKit.ContextMenu items={items}>
      <UI.View />
    </GlassKit.ContextMenu>
  ),
  EditMenu: (
    <GlassKit.EditMenu items={items}>
      <UI.View />
    </GlassKit.EditMenu>
  ),
  Map: <GlassKit.Map center={{ latitude: 0, longitude: 0 }} markers={[]} label="Trip" />,
  PageIndicator: (
    <GlassKit.PageIndicator
      count={3}
      page={0}
      onPageChange={() => {}}
      accessibilityLabel="Page"
    />
  ),
  ActionPresentationProvider: (
    <GlassKit.ActionPresentationProvider>
      <UI.View />
    </GlassKit.ActionPresentationProvider>
  ),
}

// The platform routes remain explicit choices even in the opposite app design.
// Check the selected implementation as well as the surface it renders. Some
// hosts (e.g. Glass.Group on Android) produce the same View in both designs.
const drawn = { ...Drawn, 'Glass.Group': Drawn.Glass.Group }
const system = { ...System, 'Glass.Group': System.Glass.Group }

function cases(platform: Phone, name: string, defaultSystem: boolean) {
  const other = platform === 'ios' ? 'android' : 'ios'
  const systemOnly = name === 'Tooltip' || name === 'TooltipSimple'
  const scenarios: [Design | undefined, Override | undefined, boolean][] = [
    [undefined, undefined, defaultSystem],
    ['native', undefined, true],
    ['same-style', undefined, systemOnly],
    [{ [other]: 'native' }, undefined, defaultSystem],
    [{ [other]: 'same-style' }, undefined, defaultSystem],
    [{ [platform]: 'native', [other]: 'same-style' }, undefined, true],
    [{ [platform]: 'same-style', [other]: 'native' }, undefined, systemOnly],
    ['same-style', true, true],
    ['native', false, false],
    ['same-style', platform, true],
    ['native', other, false],
    ['same-style', [platform], true],
    ['native', [other], false],
    ['native', [], false],
    ['same-style', 'mobile', true],
    ['same-style', ['mobile'], true],
  ]
  return scenarios
}

export function checkDesign(platform: Phone) {
  const android = platform === 'android'
  const rows = controls(android)
  test('the table follows native declarations, named exports and the glass family', async () => {
    expect(getNativeCapabilities().platform).toBe(platform)
    const root = join(import.meta.dirname, '../../packages/ui/src/components')
    const names = [...Object.keys(rows), ...Object.keys(glass)].map((name) =>
      name.toLowerCase()
    )
    for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!file.includes('/') || !/\.tsx?$/.test(file)) continue
      const source = readFileSync(join(root, file), 'utf8')
      if (/\bnative\s*\?\s*:|\bnative:\s*styled\.dynamic/.test(source))
        expect(names, file).toContain(file.split('/')[1].replaceAll('-', ''))
    }
    const expected = Object.keys(glass).sort()
    for (const entry of [Drawn, GlassKit])
      expect(
        [...Object.keys(entry).filter((k) => /^[A-Z]/.test(k)), 'Glass.Group'].sort()
      ).toEqual(expected)
    expect(UI.Glass).toBe(GlassKit.Glass)
    expect(UI.GlassButton).toBe(GlassKit.GlassButton)
    expect((await import('thestralui/glass/action')).GlassButton).toBe(
      GlassKit.GlassButton
    )
    expect((await import('thestralui/glass/native-button')).GlassButton).toBe(
      System.GlassButton
    )
  })

  test('without setup, ordinary menus stay drawn and required hosts report their missing setup', async () => {
    for (const [name, root] of [
      ['Menu', UI.Menu],
      ['ContextMenuRoot', UI.ContextMenu],
    ] as const) {
      await mount(menu(root), undefined, (tree) => {
        expect(tree.findByProps({ testID: 'open-menu' })).toBeDefined()
        expect(count(MenuView)(tree)).toBe(0)
      })
      await expect(mount(menu(root), 'native', () => {})).rejects.toThrow(
        '[ThestralUI] ' +
          name +
          ' on ' +
          platform +
          ': Missing native module NativeMenuAdapter. Register Expo UI or Zeego before mounting native menus.'
      )
    }
    await expect(mount(glass.Glass, 'same-style', () => {})).rejects.toThrow(
      /setupSameStyleGlass/
    )
  })

  test('config creation snapshots the current platform choice', () => {
    const design: Record<Phone, Look> = { ios: 'native', android: 'same-style' }
    configure(design)
    design[platform] = android ? 'native' : 'same-style'
    expect(shouldRenderNativePlatform()).toBe(android ? null : 'ios')
    configure('same-style')
    expect(resolveControl('NavigationTabs')).toMatchObject({
      kind: 'native',
      view: android ? 'MaterialNavigationView' : 'NavigationScrollRegionView',
    })
  })

  describe('configured controls', () => {
    beforeAll(() => {
      Drawn.setupSameStyleGlass()
      registerNativeMenuAdapter(createExpoUIMenuAdapter({ MenuView }))
      UI.setupNativeSheet(platform, SheetView)
      const { modules } = getNativeCapabilities()
      if (android) {
        Object.assign(modules.ThestralMaterialControls, {
          showToast,
          dismissToast: vi.fn(),
        })
        Object.assign(modules.ThestralMaterial, { dialog: presentAlert })
      } else {
        getBurnt().set({ enabled: true, toast: showToast, dismissAllAlerts: vi.fn() })
        Object.assign(modules.ThestralPresentation, { alert: presentAlert })
      }
    })

    test.each(Object.entries(rows))(
      '%s selects the configured host unless the prop overrides it',
      async (name, fixture) => {
        for (const scenario of cases(platform, name, fixture.defaultSystem)) {
          const [design, native, expected] = scenario
          const element =
            native == null ? fixture.element : cloneElement(fixture.element, { native })
          presentAlert.mockClear()
          showToast.mockClear()
          await mount(element, design, async (root) => {
            if (name === 'Toast')
              await act(async () => {
                UI.toast('Saved', { id: 'notice', toasterId: 'design' })
              })
            expect(fixture.systemCount(root), JSON.stringify(scenario)).toBe(
              Number(expected)
            )
            if (name === 'Toast')
              await act(async () => {
                UI.toast.dismiss('notice')
              })
          })
        }
      }
    )

    test.each(Object.keys(glass) as (keyof typeof glass)[])(
      'glass %s follows the setting and individual overrides',
      async (name) => {
        const fixture: Example = glass[name]
        for (const scenario of cases(platform, name, true)) {
          const [design, native, expected] = scenario
          const element = native == null ? fixture : cloneElement(fixture, { native })
          await mount(element, design, (root) => {
            expect(count(system[name])(root), JSON.stringify(scenario)).toBe(
              Number(expected)
            )
            expect(count(drawn[name])(root), JSON.stringify(scenario)).toBe(
              Number(!expected)
            )
          })
        }
      }
    )

    test('a system menu delegates to UIKit only when its glass trigger is a system button', async () => {
      const { ThestralGlass } = getNativeCapabilities().modules
      const previous = ThestralGlass.buttonMenus
      ThestralGlass.buttonMenus = true
      try {
        for (const native of [true, false]) {
          const select = vi.fn()
          await mount(
            <UI.Menu native>
              <UI.Menu.Trigger asChild>
                <GlassKit.GlassButton native={native} title="More" />
              </UI.Menu.Trigger>
              <UI.Menu.Content>
                <UI.Menu.Item key="archive" onSelect={select}>
                  <UI.Menu.ItemTitle>Archive</UI.Menu.ItemTitle>
                </UI.Menu.Item>
              </UI.Menu.Content>
            </UI.Menu>,
            native ? 'same-style' : 'native',
            (root) => {
              const ownsMenu = !android && native
              expect(count(MenuView)(root)).toBe(Number(!ownsMenu))
              expect(count(System.GlassButton)(root)).toBe(Number(native))
              expect(count(Drawn.GlassButton)(root)).toBe(Number(!native))
              if (ownsMenu) {
                const button = root.findByType('GlassButtonView' as never).props
                expect(button.menuItems).toMatchObject([
                  { identifier: 'archive', title: 'Archive' },
                ])
                button.onMenuAction({ nativeEvent: { id: button.menuItems[0].id } })
              } else {
                const adapter = root.findByType(MenuView).props
                expect(adapter.actions).toMatchObject([
                  { id: 'archive', title: 'Archive' },
                ])
                adapter.onPressAction({ nativeEvent: { event: 'archive' } })
              }
              expect(select).toHaveBeenCalledOnce()
            }
          )
        }
      } finally {
        ThestralGlass.buttonMenus = previous
      }
    })

    test('a drawn presentation keeps its dialog and field drawn under a native app design', async () => {
      const api = createRef<Drawn.PresentationActions>()
      function Consumer() {
        const actions = Drawn.useActionPresentation()
        useImperativeHandle(api, () => actions, [actions])
        return null
      }
      const adaptive: Example = (
        <GlassKit.ActionPresentationProvider>
          <Consumer />
        </GlassKit.ActionPresentationProvider>
      )
      for (const provider of [
        cloneElement(adaptive, { key: 'override', native: false }),
        <Drawn.ActionPresentationProvider key="direct">
          <Consumer />
        </Drawn.ActionPresentationProvider>,
      ]) {
        presentAlert.mockClear()
        await mount(provider, 'native', async (root) => {
          await act(async () => {
            void api.current!.alert({
              title: 'Edit trip',
              fields: [{ id: 'city', value: 'Oslo' }],
              actions: [{ id: 'save', title: 'Save' }],
            })
          })
          expect(presentAlert).not.toHaveBeenCalled()
          expect(
            count(android ? 'MaterialDialogView' : 'PresentationContentView')(root)
          ).toBe(0)
          expect(count(android ? 'MaterialTextFieldView' : 'SystemInputView')(root)).toBe(
            0
          )
          expect(root.findByType('TextInput' as never).props).toMatchObject({
            testID: 'city',
            value: 'Oslo',
          })
        })
      }
    })

    test('direct imports retain their platform and drawn hosts under the opposite setting', async () => {
      const action = android ? 'MaterialActionView' : 'GlassButtonView'
      const surface = android ? 'MaterialSurfaceView' : 'GlassView'
      for (const [entry, design] of [
        [System, 'same-style'],
        [Drawn, 'native'],
      ] as const) {
        await mount(
          <entry.Glass>
            <entry.GlassButton title="Save" />
          </entry.Glass>,
          design,
          (root) => {
            expect(count(surface)(root)).toBe(Number(entry === System))
            expect(count(action)(root)).toBe(Number(entry === System))
            expect(
              root.findAll((node) => typeof node.type === 'string').length
            ).toBeGreaterThan(0)
          }
        )
      }
    })
  })
}
