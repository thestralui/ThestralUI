import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { Menu } from '@thestralui/menu'
import { Toast as UnstyledToast } from '@thestralui/toast'
import type { ReactElement } from 'react'
import { createRequire } from 'node:module'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'
import {
  Adapt,
  Button,
  Card,
  ListItem,
  Select,
  Tabs,
  Text,
  Toast,
  ToggleGroup,
  toast,
} from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

// iOS multipliers from React Native's RCTFontSizeMultiplier.
const ax5 = 3.571
const axScales = [1.786, 2.143, 2.643, 3.143, ax5]
const config = createThestralUI(defaultConfig)
let tree: TestRenderer.ReactTestRenderer

afterEach(async () => {
  await act(async () => tree?.unmount())
  vi.restoreAllMocks()
})

function watchDimensions() {
  // The native core test bundle loads its platform host through CommonJS.
  const { Dimensions } = createRequire(import.meta.url)(
    '@thestralui/fake-react-native'
  ) as typeof import('react-native')
  const window = { width: 320, height: 800, scale: 2, fontScale: 1 }
  const listeners = new Set<Parameters<typeof Dimensions.addEventListener>[1]>()
  vi.spyOn(Dimensions, 'get').mockImplementation(() => window)
  vi.spyOn(Dimensions, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener)
    return { remove: () => listeners.delete(listener) }
  })
  return {
    listeners,
    setScale: (scale: number) =>
      act(async () => {
        window.fontScale = scale
        for (const listener of listeners) listener({ window, screen: window })
      }),
  }
}

async function mount(children: ReactElement) {
  const { setScale } = watchDimensions()
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {children}
      </ThestralUIProvider>
    )
  })
  return setScale
}

test('independent providers share the platform listener and release it after the last unmount', async () => {
  const { listeners, setScale } = watchDimensions()
  const provider = (id: string) => (
    <ThestralUIProvider key={id} config={config} defaultTheme="light">
      <Card.Footer testID={id} />
    </ThestralUIProvider>
  )
  await act(async () => {
    tree = TestRenderer.create(
      <>
        {provider('first')}
        {provider('second')}
      </>
    )
  })
  expect(listeners.size).toBe(1)
  await setScale(ax5)
  expect(style(host('first')).flexDirection).toBe('column')
  expect(style(host('second')).flexDirection).toBe('column')
  await act(async () => tree.update(<>{provider('second')}</>))
  expect(listeners.size).toBe(1)
  await setScale(1)
  expect(style(host('second')).flexDirection).toBe('row')
  await act(async () => tree.unmount())
  expect(listeners.size).toBe(0)
})

function host(id: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
}

function label(text: string) {
  return tree.root.find(
    (node) => (node.type as string) === 'Text' && node.props.children === text
  )
}

function parentHost(node: ReactTestInstance) {
  let parent = node.parent
  while (parent && typeof parent.type !== 'string') parent = parent.parent
  if (!parent) throw Error('Missing parent host')
  return parent
}

function style(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
}

test('list and footer actions stack at AX5 while labels and explicit sizing survive the change', async () => {
  const changePlan = vi.fn()
  const setScale = await mount(
    <>
      <ListItem
        testID="list"
        title="Review the trip plan"
        subTitle="Check every stop"
        iconAfter={() => <Button onPress={changePlan}>Change plan</Button>}
      />
      <ListItem testID="composed">
        <ListItem.Text>Read the trip plan</ListItem.Text>
        <ListItem.Text ellipsis>Keep compact</ListItem.Text>
        <ListItem.Text ellipsis={false}>Always wrap</ListItem.Text>
        <ListItem.Text numberOfLines={2}>Two lines</ListItem.Text>
      </ListItem>
      <Card>
        <Card.Header testID="header">
          <Text>Trip details</Text>
          <Button>Review trip</Button>
        </Card.Header>
        <Card.Footer testID="footer">
          <Button>Save draft</Button>
          <Button>Send plan</Button>
        </Card.Footer>
        <Card.Footer testID="fixed" flexDirection="row" height={68} />
      </Card>
    </>
  )
  for (const scale of [1, 1.353, ...axScales, 1]) {
    await setScale(scale)
    const enlarged = axScales.includes(scale)
    expect(style(host('header')).flexDirection).toBe('column')
    if (enlarged) {
      const row = style(host('list'))
      expect(row.paddingStart ?? row.paddingLeft).toBe(4)
      expect(row.paddingEnd ?? row.paddingRight).toBe(4)
    }
    for (const id of ['list', 'composed', 'footer']) {
      expect(style(host(id)).flexDirection, id).toBe(enlarged ? 'column' : 'row')
    }
    for (const text of [
      'Review the trip plan',
      'Check every stop',
      'Read the trip plan',
    ]) {
      expect(label(text).props.numberOfLines, text).toBe(enlarged ? undefined : 1)
    }
    expect(label('Keep compact').props.numberOfLines).toBe(1)
    expect(label('Always wrap').props.numberOfLines).toBeUndefined()
    expect(label('Two lines').props.numberOfLines).toBe(2)
    expect(style(host('fixed'))).toMatchObject({ height: 68, flexDirection: 'row' })
    for (const text of ['Change plan', 'Review trip', 'Save draft', 'Send plan']) {
      expect(parentHost(label(text)).props.role).toBe('button')
    }
    if (scale === ax5) {
      await act(async () => parentHost(label('Change plan')).props.onClick(pressEvent()))
      expect(changePlan).toHaveBeenCalledTimes(1)
    }
  }
})

test.each(['ltr', 'rtl'] as const)(
  'single-label choices reserve the trailing check at AX5 in %s',
  async (direction) => {
    const longLabel = 'A favourite place by the old harbour and its longer promenade'
    const setScale = await mount(
      <>
        <ListItem
          testID="titled-choice"
          checked={false}
          direction={direction}
          title={longLabel}
        />
        <ListItem testID="composed-choice" checked direction={direction}>
          <ListItem.Text>Favourites</ListItem.Text>
        </ListItem>
        <ListItem testID="other-contents" checked direction={direction}>
          <ListItem.Text>Account</ListItem.Text>
          <Button>Manage list</Button>
        </ListItem>
      </>
    )
    await setScale(ax5)
    expect(style(host('other-contents')).flexDirection).toBe('column')
    for (const [id, text] of [
      ['titled-choice', longLabel],
      ['composed-choice', 'Favourites'],
    ]) {
      const root = host(id)
      expect(style(root)).toMatchObject({
        direction,
        flexDirection: 'row',
        alignItems: 'center',
      })
      const content = parentHost(label(text))
      expect(style(content)).toMatchObject({ flexShrink: 1, minWidth: 0 })
      expect(label(text).props.numberOfLines).toBeUndefined()
      const slots = root.findAll(
        (node) => typeof node.type === 'string' && node.props['aria-hidden'] === true
      )
      expect(slots).toHaveLength(1)
      expect(style(slots[0])).toMatchObject({ width: 20, height: 20, flexShrink: 0 })
      expect(parentHost(slots[0])).toBe(root)
      expect(parentHost(content)).toBe(root)
      expect(root.findAll((node) => node === content || node === slots[0])).toEqual([
        content,
        slots[0],
      ])
    }
  }
)

test('custom Select shows the whole selected value and option and preserves explicit truncation', async () => {
  const setScale = await mount(
    <Select open value="bay">
      <Select.Trigger testID="trigger">
        <Select.Value testID="value" />
        <Select.Icon testID="chevron" />
      </Select.Trigger>
      <Adapt when>
        <Adapt.Contents />
      </Adapt>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="bay">
            <Select.ItemText testID="option">The bay and the old port</Select.ItemText>
            <Select.ItemIndicator testID="check" />
          </Select.Item>
          <Select.Item value="city">
            <Select.ItemText testID="compact" ellipsis>
              City limits
            </Select.ItemText>
          </Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
  for (const scale of [1, ax5, 1]) {
    await setScale(scale)
    for (const id of ['value', 'option']) {
      expect(host(id).props.children).toBe('The bay and the old port')
      expect(host(id).props.numberOfLines, id).toBe(scale === ax5 ? undefined : 1)
    }
    expect(host('compact').props.numberOfLines).toBe(1)
    expect(host('chevron')).toBeDefined()
    expect(host('check')).toBeDefined()
  }
})

test('a narrow button makes room for enlarged Arabic clusters and restores its inset', async () => {
  const title = 'احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق'
  const setScale = await mount(
    <>
      <Button testID="arabic" width={80}>
        {title}
      </Button>
      <Button testID="custom-padding" width={160} paddingInline={12}>
        Custom
      </Button>
    </>
  )
  for (const scale of [1, 2, 1]) {
    await setScale(scale)
    const frame = style(host('arabic'))
    const inset = scale === 2 ? 0 : 16
    const custom = style(host('custom-padding'))
    expect(custom.paddingStart ?? custom.paddingLeft).toBe(12)
    expect(custom.paddingEnd ?? custom.paddingRight).toBe(12)
    expect(frame.paddingStart ?? frame.paddingLeft).toBe(inset)
    expect(frame.paddingEnd ?? frame.paddingRight).toBe(inset)
    expect(frame.width).toBe(80)
    expect(label(title).props.numberOfLines).toBeUndefined()
  }
})

test('a height-limited centered iOS title remains readable and keeps its press target', async () => {
  const title = 'احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق'
  const onPress = vi.fn()
  const onTextLayout = vi.fn()
  const textProps = { testID: 'wrapped-text', onTextLayout }
  const setScale = await mount(
    <>
      <Button testID="wrap-title" width={80} onPress={onPress} textProps={textProps}>
        {title}
      </Button>
      <Button testID="explicit-limit" width={80} textProps={{ numberOfLines: 1 }}>
        Short
      </Button>
    </>
  )
  const viewports = () =>
    host('wrap-title').findAll((node) => (node.type as string) === 'ScrollView')
  expect(label(title).props.onTextLayout).toBe(onTextLayout)
  await setScale(ax5)
  expect(viewports()).toHaveLength(0)
  expect(label('Short').props.numberOfLines).toBe(1)
  expect(label('Short').props.onTextLayout).toBeUndefined()
  const layout = (x: number) =>
    act(async () => {
      label(title).props.onTextLayout({
        nativeEvent: { lines: [{ x: 3 }, { x }] },
      })
    })
  await layout(4)
  expect(viewports()).toHaveLength(0)
  await layout(0)
  expect(onTextLayout).toHaveBeenCalledTimes(2)
  if (process.env.TEST_NATIVE_PLATFORM === 'ios') {
    expect(viewports()).toHaveLength(1)
    expect(viewports()[0].props.disableScrollViewPanResponder).toBe(true)
    expect(viewports()[0].props.alwaysBounceVertical).toBe(false)
  } else {
    expect(viewports()).toHaveLength(0)
  }
  expect(host('wrap-title').props.role).toBe('button')
  await act(async () => host('wrap-title').props.onClick(pressEvent()))
  expect(onPress).toHaveBeenCalledTimes(1)
  await setScale(1)
  expect(viewports()).toHaveLength(0)
  expect(label(title).props.onTextLayout).toBe(onTextLayout)
})

test('horizontal tabs can wrap at every text size while vertical tabs and caller dimensions stay intact', async () => {
  const setScale = await mount(
    <>
      <Tabs defaultValue="plan">
        <Tabs.List testID="tabs">
          <Tabs.Tab testID="plan" value="plan">
            Trip plan
          </Tabs.Tab>
          <Tabs.Tab testID="draft" maxWidth={160} value="draft">
            Draft itinerary
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Tabs orientation="vertical" defaultValue="map">
        <Tabs.List testID="vertical">
          <Tabs.Tab value="map">Map</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </>
  )
  for (const scale of [1, ax5, 1]) {
    await setScale(scale)
    expect(style(host('tabs')).flexWrap).toBe('wrap')
    expect(style(host('vertical')).flexWrap).not.toBe('wrap')
    expect(style(host('draft')).maxWidth).toBe(160)
    if (scale === ax5) {
      expect(style(host('plan'))).toMatchObject({ flexBasis: 'auto', maxWidth: '100%' })
      expect(style(label('Trip plan')).flexShrink).toBe(1)
    }
  }
})

test('menu triggers wrap at AX1 through AX5 and respect explicit layout', async () => {
  const setScale = await mount(
    <>
      <Menu.TriggerGroup testID="menu">
        <Button>Account settings</Button>
        <Button>Notification preferences</Button>
      </Menu.TriggerGroup>
      <Menu.TriggerGroup testID="compact-menu" flexWrap="nowrap" />
    </>
  )
  for (const scale of [1, 1.353, ...axScales, 1]) {
    await setScale(scale)
    const menu = host('menu')
    expect(style(menu).flexWrap).toBe(axScales.includes(scale) ? 'wrap' : 'nowrap')
    expect(style(host('compact-menu')).flexWrap).toBe('nowrap')
    expect(menu.props.role).toBe('menubar')
  }
})

test('a selected toggle resolves its fill and label from the active palette on first paint', async () => {
  await mount(
    <ToggleGroup type="single" defaultValue="one">
      <ToggleGroup.Item testID="selected" value="one">
        <Text>Save</Text>
      </ToggleGroup.Item>
      <ToggleGroup.Item testID="other" value="two">
        <Text>Details</Text>
      </ToggleGroup.Item>
    </ToggleGroup>
  )
  const lightColor = (color: string | { dynamic: { light: string } }) =>
    typeof color === 'string' ? color : color.dynamic.light
  const background = lightColor(style(host('selected')).backgroundColor)
  const foreground = lightColor(style(label('Save')).color)
  expect(background).toBeTruthy()
  expect(foreground).toBeTruthy()
  expect(background).not.toBe('background')
  expect(foreground).not.toBe(background)
  expect(background).not.toBe(lightColor(style(host('other')).backgroundColor))
})

test('a row of labeled toggles wraps at AX5 and keeps its selection when text size returns to standard', async () => {
  const onValueChange = vi.fn()
  const setScale = await mount(
    <>
      <ToggleGroup
        testID="row"
        type="multiple"
        flexDirection="row"
        onValueChange={onValueChange}
      >
        <ToggleGroup.Item testID="bus" value="bus" size="sm">
          <Text>Bus routes through the old port</Text>
        </ToggleGroup.Item>
        <ToggleGroup.Item testID="bike" value="bike" width={90} height={64}>
          <Text>Bike paths</Text>
        </ToggleGroup.Item>
      </ToggleGroup>
      <ToggleGroup
        testID="vertical-toggles"
        type="multiple"
        orientation="vertical"
        flexDirection="column"
      />
    </>
  )
  for (const scale of [1, ax5, 1]) {
    await setScale(scale)
    const enlarged = scale === ax5
    expect(style(host('row')).flexWrap === 'wrap').toBe(enlarged)
    expect(style(host('vertical-toggles')).flexWrap).not.toBe('wrap')
    expect(style(host('bike'))).toMatchObject({ width: 90, height: 64 })
    const button = host('bus')
    const minimum = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
    expect(typeof style(button).width).not.toBe('number')
    expect(typeof style(button).height).not.toBe('number')
    expect(style(button)).toMatchObject({
      minWidth: minimum,
      minHeight: minimum,
      maxWidth: '100%',
    })
    if (enlarged) {
      await act(async () => button.props.onClick(pressEvent()))
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['bus'])
    }
  }
  expect(host('bus').props['aria-pressed']).toBe(true)
  expect(style(host('bus')).backgroundColor).not.toEqual(
    style(host('bike')).backgroundColor
  )
  expect(style(label('Bus routes through the old port')).color).not.toEqual(
    style(host('bus')).backgroundColor
  )
})

test.each([
  ['styled', Toast],
  ['unstyled', UnstyledToast],
] as const)(
  '%s toast offsets follow measured AX5 content and action labels can grow',
  async (_name, Notification) => {
    const setScale = await mount(
      <Notification
        toasterId="reflow"
        expand
        reducedMotion
        closeButton
        duration={Infinity}
        gap={8}
        toastHeight={56}
        position="top-center"
      >
        <Notification.Viewport portalToRoot={false}>
          <Notification.List />
        </Notification.Viewport>
      </Notification>
    )
    await act(async () => {
      toast('Last in stack', { toasterId: 'reflow' })
      toast('Middle of stack', { toasterId: 'reflow' })
      toast('Front of stack', {
        toasterId: 'reflow',
        action: { label: 'Send the trip plan' },
        cancel: { label: 'Keep my draft' },
      })
    })
    const card = (title: string) => {
      let node = label(title)
      while (node.props.role !== 'status') node = parentHost(node)
      return node
    }
    const offset = (title: string) => {
      let node = parentHost(card(title))
      while (style(node).position !== 'absolute') node = parentHost(node)
      return style(node).transform.find(
        (entry: { translateY?: number }) => entry.translateY !== undefined
      ).translateY
    }
    for (const scale of [1, ax5, 1]) {
      await setScale(scale)
      const enlarged = scale === ax5
      const action = parentHost(label('Send the trip plan'))
      const cancel = parentHost(label('Keep my draft'))
      const body = parentHost(parentHost(label('Front of stack')))
      const close = body.find(
        (node) =>
          typeof node.type === 'string' &&
          node.props['aria-label'] === 'Close toast' &&
          typeof node.props.onClick === 'function'
      )
      expect(style(body).flexDirection).toBe(enlarged ? 'column' : 'row')
      expect(parentHost(close)).toBe(body)
      const minimum = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
      for (const target of [action, cancel, close]) {
        expect(style(target)).toMatchObject({ minWidth: minimum, minHeight: minimum })
      }
      expect(parentHost(action)).toBe(parentHost(cancel))
      expect(style(parentHost(action)).flexDirection).toBe(enlarged ? 'column' : 'row')
      if (enlarged) {
        for (const button of [action, cancel])
          expect(style(button).height).toBeUndefined()
        expect(style(label('Send the trip plan')).flexShrink).toBe(1)
        expect(style(label('Keep my draft')).flexShrink).toBe(1)
        expect(style(close).height).toBeUndefined()
      }
      await act(async () => {
        card('Front of stack').props.onLayout({
          nativeEvent: { layout: { height: 190 } },
        })
        card('Middle of stack').props.onLayout({
          nativeEvent: { layout: { height: 230 } },
        })
      })
      expect(offset('Middle of stack')).toBe(enlarged ? 198 : 64)
      expect(offset('Last in stack')).toBe(enlarged ? 436 : 128)
    }
  }
)
