import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { families, tree, type Family, type Props } from './stateOwnershipCases'

let rendered: ReactTestRenderer | undefined

async function mount(family: Family, props: Props) {
  await act(async () => {
    rendered = TestRenderer.create(tree(family, props), {
      createNodeMock: () => ({
        measure(callback: (...bounds: number[]) => void) {
          callback(0, 0, 100, 100, 0, 0)
        },
      }),
    })
  })
  return rendered!
}

afterEach(async () => {
  await act(async () => rendered?.unmount())
  rendered = undefined
})

function read(view: ReactTestRenderer, family: Family) {
  function value(id: string) {
    const { props } = view.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === id
    )
    if (family.name === 'ToggleGroup') {
      const styles = [props.style].flat(Infinity)
      return styles.some((style) => style?.opacity === 0.5) ? 'on' : 'off'
    }
    if (family.name === 'Slider')
      return props.accessibilityValue?.now ?? props[family.attribute]
    return (
      props.accessibilityState?.[family.attribute.slice('aria-'.length)] ??
      props[family.attribute]
    )
  }
  if (family.name === 'Slider') return [Number(value('two'))]
  if (typeof family.initial === 'boolean') return value('two')
  return ['one', 'two']
    .filter((id) => value(id) === (family.name === 'ToggleGroup' ? 'on' : true))
    .join(',')
}

async function sliderResponder(view: ReactTestRenderer) {
  const track = view.root
    .findAll((node) => node.props.testID === 'track' && node.props.onLayout)
    .at(-1)!
  await act(async () =>
    track.props.onLayout({ nativeEvent: { layout: { width: 100, height: 100 } } })
  )
  return view.root
    .findAll(
      (node) => node.props.onMoveShouldSetResponderCapture && node.props.onResponderGrant
    )
    .at(-1)!
}

function touch(x: number, y: number) {
  const event = pressEvent(x, y)
  return { ...event, nativeEvent: { ...event.nativeEvent, locationX: x, locationY: y } }
}

async function interact(view: ReactTestRenderer, family: Family) {
  if (family.name === 'Slider') {
    const responder = await sliderResponder(view)
    await act(async () => responder.props.onResponderGrant(touch(20, 20)))
  } else {
    const button = view.root
      .findAll(
        (node) => node.props.testID === 'two' && typeof node.props.onPress === 'function'
      )
      .at(-1)!
    await act(async () => button.props.onPress({}))
  }
}

describe.each(families)('$name native state ownership', (family) => {
  it('reports the request, keeps the owner value and accepts an updated prop', async () => {
    const change = vi.fn()
    const props = { [family.prop]: family.initial, [family.onChange]: change }
    const view = await mount(family, props)
    expect(read(view, family)).toEqual(family.initial)
    await interact(view, family)
    expect(change.mock.calls.map(([value]) => value)).toEqual([family.next])
    expect(read(view, family)).toEqual(family.initial)
    await act(async () =>
      view.update(tree(family, { ...props, [family.prop]: family.next }))
    )
    expect(read(view, family)).toEqual(family.next)
  })

  it('commits the request when its initial state comes from a default', async () => {
    const change = vi.fn()
    const view = await mount(family, {
      [family.defaultProp]: family.initial,
      [family.onChange]: change,
    })
    expect(read(view, family)).toEqual(family.initial)
    await interact(view, family)
    expect(change.mock.calls.map(([value]) => value)).toEqual([family.next])
    expect(read(view, family)).toEqual(family.next)
  })
})

it.each(['horizontal', 'vertical'])(
  'reports zero throughout a %s Slider gesture',
  async (orientation) => {
    const slider = families.find((family) => family.name === 'Slider')!
    const onValueChange = vi.fn()
    const onSlideStart = vi.fn()
    const onSlideMove = vi.fn()
    const onSlideEnd = vi.fn()
    const view = await mount(slider, {
      value: [19],
      orientation,
      onValueChange,
      onSlideStart,
      onSlideMove,
      onSlideEnd,
    })
    const responder = await sliderResponder(view)
    const event = touch(0, 100)
    await act(async () => {
      responder.props.onResponderGrant(event)
      responder.props.onResponderMove(event)
      responder.props.onResponderRelease(event)
    })
    expect(onSlideStart).toHaveBeenCalledWith(event, 0, 'track')
    expect(onSlideMove).toHaveBeenCalledWith(event, 0)
    expect(onSlideEnd).toHaveBeenCalledWith(event, 0)
    expect(onValueChange).toHaveBeenCalledWith([0])
    expect(read(view, slider)).toEqual([19])
  }
)
