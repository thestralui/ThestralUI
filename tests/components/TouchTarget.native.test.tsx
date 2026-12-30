import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'
import {
  Button,
  Checkbox,
  RadioGroup,
  Slider,
  Switch,
  Tabs,
  ToggleGroup,
} from 'thestralui'
import { expect, test } from 'vitest'
import { compare, loadBaseline, type Violation } from '../../repo/ci/lib/exceptions'

const config = createThestralUI(defaultConfig)
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const families = {
  Button: 'actions/button/button',
  Checkbox: 'forms/checkbox/checkbox',
  Switch: 'forms/switch/switch',
  RadioGroup: 'forms/radio-group/radio-group',
  Slider: 'forms/slider/slider',
  Tabs: 'navigation/tabs/tabs',
  ToggleGroup: 'actions/toggle-group/toggle-group',
} as const

function host(tree: TestRenderer.ReactTestRenderer, id: string) {
  return tree.root.find(
    (node) => typeof node.type === 'string' && node.props.testID === id
  )
}

// The tab contains a known 20 × 20 icon. Other targets use their explicit frame dimensions.
function effectiveTarget(node: ReactTestInstance, content = 0) {
  const style = Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
  const inset = node.props.hitSlop ?? 0
  const slop = (side: string) => (typeof inset === 'number' ? inset : (inset[side] ?? 0))
  const horizontal =
    (style.paddingStart ?? style.paddingLeft ?? style.paddingHorizontal ?? 0) +
    (style.paddingEnd ?? style.paddingRight ?? style.paddingHorizontal ?? 0)
  const vertical =
    (style.paddingTop ?? style.paddingVertical ?? 0) +
    (style.paddingBottom ?? style.paddingVertical ?? 0)
  const dimension = (axis: 'width' | 'height', minimum: string, padding: number) => {
    const fixed = style[axis]
    if (typeof fixed !== 'number' && !content && typeof style[minimum] !== 'number')
      throw Error(`No resolved ${axis} for ${node.props.testID}`)
    return Math.max(
      typeof fixed === 'number'
        ? fixed
        : content + padding + 2 * (style.borderWidth ?? 0),
      style[minimum] ?? 0
    )
  }
  return {
    width: dimension('width', 'minWidth', horizontal) + slop('left') + slop('right'),
    height: dimension('height', 'minHeight', vertical) + slop('top') + slop('bottom'),
  }
}

function finding(
  node: ReactTestInstance,
  family: keyof typeof families,
  size: string,
  content = 0
): Violation[] {
  const box = effectiveTarget(node, content)
  if (box.width >= 44 && box.height >= 44) return []
  const snippet = `${family} ${size} ${box.width}x${box.height}`
  return [
    {
      path: `packages/ui/src/components/${families[family]}.skin.tsx`,
      rule: 'T-14/native-touch-target',
      snippet,
      message: `${snippet} pt, minimum 44 pt including hitSlop`,
    },
  ]
}

test('T-14 rejects a shrunken native target including asymmetric hitSlop', async () => {
  let renderer!: TestRenderer.ReactTestRenderer
  const sample = (bottom: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button
        testID="sample"
        circular
        size="xs"
        width={28}
        height={28}
        minWidth={28}
        minHeight={28}
        maxWidth={28}
        maxHeight={28}
        hitSlop={{ left: 8, right: 8, top: 8, bottom }}
      />
    </ThestralUIProvider>
  )
  await act(async () => {
    renderer = TestRenderer.create(sample(8))
  })
  try {
    expect(finding(host(renderer, 'sample'), 'Button', 'seed')).toEqual([])
    await act(async () => {
      renderer.update(sample(7))
    })
    expect(finding(host(renderer, 'sample'), 'Button', 'seed')).toMatchObject([
      { snippet: 'Button seed 44x43' },
    ])
  } finally {
    await act(async () => renderer.unmount())
  }
})

test('T-14 measures fixed native frames plus hitSlop at every control size', async () => {
  let renderer!: TestRenderer.ReactTestRenderer
  await act(async () => {
    renderer = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        {sizes.map((size) => (
          <View key={size}>
            <Button testID={`Button-${size}`} circular size={size} aria-label="Add" />
            <Checkbox testID={`Checkbox-${size}`} size={size} />
            <Switch testID={`Switch-${size}`} size={size}>
              <Switch.Thumb />
            </Switch>
            <RadioGroup value="a">
              <RadioGroup.Item testID={`RadioGroup-${size}`} value="a" size={size} />
            </RadioGroup>
            <Slider defaultValue={[50]} size={size} width={120}>
              <Slider.Track />
              <Slider.Thumb index={0} testID={`Slider-${size}`} />
            </Slider>
            <Tabs size={size} defaultValue="a">
              <Tabs.List>
                <Tabs.Tab value="a" testID={`Tabs-${size}`} aria-label="Account">
                  <View width={20} height={20} />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs>
            <ToggleGroup type="single">
              <ToggleGroup.Item
                size={size}
                value="a"
                testID={`ToggleGroup-${size}`}
                aria-label="Bold"
              />
            </ToggleGroup>
          </View>
        ))}
      </ThestralUIProvider>
    )
  })
  try {
    const findings = sizes.flatMap((size) =>
      (Object.keys(families) as (keyof typeof families)[]).flatMap((family) =>
        finding(
          host(renderer, `${family}-${size}`),
          family,
          size,
          family === 'Tabs' ? 20 : 0
        )
      )
    )
    const output = process.env.A11Y_DEVICE_TARGETS_NATIVE_FINDINGS
    if (output) await writeFile(output, JSON.stringify(findings), { flag: 'wx' })
    else {
      const baseline = await loadBaseline(
        'touch-target-native',
        resolve(__dirname, '../..')
      )
      const diff = compare(findings, baseline)
      expect(diff).toEqual({ new: [], expired: [], stale: [], surplus: [] })
    }
  } finally {
    await act(async () => renderer.unmount())
  }
})
