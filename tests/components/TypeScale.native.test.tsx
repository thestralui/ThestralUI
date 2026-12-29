import { createFont, style } from 'thestralui/styling'
import {
  Paragraph,
  H1,
  Heading,
  SizableText,
} from '@thestralui/ui/components/typography/text/index'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, test, expect, vi } from 'vitest'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let tree: ReactTestRenderer | undefined
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
async function mount(child: React.ReactNode) {
  const app = (
    <ThestralUIProvider config={config} defaultTheme="light">
      {child}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return tree!.root
}
function host(id = 'target') {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
function flat(id = 'target') {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}

const config = createThestralUI({
  ...defaultConfig,
  fonts: {
    ...defaultConfig.fonts,
    body: createFont({
      ...defaultConfig.fonts.body,
      family: 'AuditBody',
      size: { ...defaultConfig.fonts.body.size, alias: 17 },
      lineHeight: { ...defaultConfig.fonts.body.lineHeight, alias: 23 },
      face: {
        400: { italic: 'AuditBodyItalic' },
        700: { normal: 'AuditBodyBold', italic: 'AuditBodyBoldItalic' },
      },
    }),
    other: createFont({
      family: 'AuditOther',
      size: { alias: 29, 4: 26, 8: 38, 10: 50 },
      lineHeight: { alias: 38, 4: 34, 8: 48, 10: 60 },
    }),
    partial: createFont({ family: 'AuditPartial', size: { 4: 30 } }),
  },
})
test('a second text host resolves relative leading once', async () => {
  await mount(
    <Text testID="target" render={<Text />} fontSize={20} lineHeight={1.5}>
      Read
    </Text>
  )
  expect(flat().lineHeight).toBe(30)
})
test('the numbered heading honors an explicit base size', async () => {
  await mount(
    <>
      <Heading testID="base" size="8">
        Heading
      </Heading>
      <H1 testID="target" size="8">
        Title
      </H1>
    </>
  )
  expect(flat().fontSize).toBe(flat('base').fontSize)
})
test('overflow works through style objects and active conditions', async () => {
  await mount(
    <>
      <Text testID="style" style={{ textOverflow: 'ellipsis' } as never}>
        Read
      </Text>
      <Text testID="target" textOverflow={'clip native:ellipsis' as never}>
        Read
      </Text>
    </>
  )
  for (const id of ['style', 'target'])
    expect(host(id).props).toMatchObject({ numberOfLines: 1, ellipsizeMode: 'tail' })
})
test('text direction reaches the native writing direction', async () => {
  await mount(
    <Text testID="target" dir="rtl">
      عربي
    </Text>
  )
  expect(flat().writingDirection).toBe('rtl')
})
test('native range descriptions merge with accessibilityValue', async () => {
  await mount(
    <Text
      testID="target"
      aria-valuemin={0}
      aria-valuemax={20}
      aria-valuenow={3}
      aria-valuetext="Three"
    >
      Read
    </Text>
  )
  expect(host().props.accessibilityValue).toEqual({
    min: 0,
    max: 20,
    now: 3,
    text: 'Three',
  })
})
test('semantic bold and implicit normal select registered native faces', async () => {
  await mount(
    <>
      <Text fontFamily="body" fontWeight="bold" testID="bold">
        Bold
      </Text>
      <Text fontFamily="body" fontStyle="italic" testID="italic">
        Italic
      </Text>
    </>
  )
  expect(flat('bold').fontFamily).toBe('AuditBodyBold')
  expect(flat('italic').fontFamily).toBe('AuditBodyItalic')
})
test('the family override keeps the heading level scale', async () => {
  await mount(
    <H1 testID="target" fontFamily="other">
      Title
    </H1>
  )
  expect(flat().fontSize).toBe(50)
})
if (android)
  test('the Android text selection color reaches the host', async () => {
    await mount(
      <Text testID="target" selectionColor="#112233">
        Read
      </Text>
    )
    expect(host().props.selectionColor).toBe('#112233')
  })
test('native text selection follows its active condition', async () => {
  await mount(
    <Text testID="target" userSelect={'auto native:none' as never}>
      Private
    </Text>
  )
  expect(host().props.selectable).toBe(false)
})
test('inherited fonts never name a native font inherit', async () => {
  await mount(
    <SizableText fontFamily="inherit" testID="target">
      Read
    </SizableText>
  )
  expect(flat().fontFamily).toBeUndefined()
})
test('conditional line limits reach the native host as numbers', async () => {
  await mount(
    <Text numberOfLines={'2 native:3' as never} testID="target">
      Read
    </Text>
  )
  expect(host().props.numberOfLines).toBe(3)
})
test('underlining and striking through combine', async () => {
  await mount(
    <Text textDecoration={'underline line-through' as never} testID="target">
      Old
    </Text>
  )
  expect(flat().textDecorationLine).toBe('underline line-through')
})
test('explicit line limits survive ellipsis in either order', async () => {
  await mount(
    <>
      <Text testID="first" numberOfLines={3} ellipsis>
        Read
      </Text>
      <Text testID="second" ellipsis numberOfLines={3}>
        Read
      </Text>
    </>
  )
  for (const id of ['first', 'second']) expect(host(id).props.numberOfLines).toBe(3)
})
test('a larger paragraph font removes stale default leading', async () => {
  await mount(
    <Paragraph fontSize={48} testID="target">
      Read
    </Paragraph>
  )
  expect(flat().lineHeight ?? 48).toBeGreaterThanOrEqual(48)
})
test('metric tokens use the authored family regardless of key order', async () => {
  await mount(
    <Text
      fontSize={'alias' as never}
      lineHeight={'alias' as never}
      fontFamily="other"
      testID="target"
    >
      Read
    </Text>
  )
  expect(flat()).toMatchObject({ fontSize: 29, lineHeight: 38 })
})
test('a partial custom face cannot inherit unrelated body leading', async () => {
  await mount(
    <Paragraph fontFamily="partial" testID="target">
      Read
    </Paragraph>
  )
  expect(flat().fontSize).toBe(30)
  expect(flat().lineHeight).toBeUndefined()
})
test('a responsive size uses the requested family scale', async () => {
  await mount(
    <SizableText size={'4 native:8' as never} fontFamily="other" testID="target">
      Read
    </SizableText>
  )
  expect(flat()).toMatchObject({ fontSize: 38, lineHeight: 48 })
})
test('a reusable metric style respects each native font', async () => {
  const piece = style({ fontSize: 'alias' as never })
  await mount(
    <>
      <Text fontFamily="body" style={piece} testID="first">
        Read
      </Text>
      <Text fontFamily="other" style={piece} testID="second">
        Read
      </Text>
    </>
  )
  expect(flat('first').fontSize).toBe(17)
  expect(flat('second').fontSize).toBe(29)
})
