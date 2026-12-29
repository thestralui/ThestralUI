import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  defaultSizing,
  ThestralUIProvider,
  Text,
} from 'thestralui/styling'
import { wrapChildrenInText } from '@thestralui/ui/components/typography/text/index'
import { ListItem } from 'thestralui'
import { expect, test } from 'vitest'

const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  sizing: { ...defaultSizing, default: 'xl' },
})
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)
const flat = (node: { props: Record<string, unknown> }) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('an unsized list item and its generated title use the configured default', () => {
  const view = mount(
    <>
      <ListItem testID="automatic" title="Automatic" />
      <ListItem testID="large" size="xl" title="Large" />
      <ListItem testID="medium" size="md" title="Medium" />
    </>
  )
  const padding = (name: string) => flat(view.getByTestId(name)).paddingStart
  expect(padding('large')).toBeGreaterThan(padding('medium'))
  expect(padding('automatic')).toBe(padding('large'))
  expect(flat(view.getByText('Automatic')).fontSize).toBe(
    flat(view.getByText('Large')).fontSize
  )
})

test('standalone list item text parts honor a numeric font size', () => {
  const view = mount(
    <>
      <ListItem.Title size={27}>Title</ListItem.Title>
      <ListItem.Text size={26}>Text</ListItem.Text>
      <ListItem.Subtitle size={25}>Subtitle</ListItem.Subtitle>
    </>
  )
  expect(
    ['Title', 'Text', 'Subtitle'].map((name) => flat(view.getByText(name)).fontSize)
  ).toEqual([27, 26, 25])
})

test('empty translated text creates no flex item and keeps zero as text', () => {
  const wrapped = wrapChildrenInText(Text, { children: ['', <>{''}</>, 0] })
  const view = mount(<>{wrapped}</>)
  expect(view.UNSAFE_root.findAll((node) => String(node.type) === 'Text')).toHaveLength(1)
  expect(view.getByText('0')).toBeTruthy()
})

test('the color shorthand reaches list icons and context descendants as well as captions', () => {
  const icon = ({ color }: { color?: string }) => (
    <Text testID="glyph" color={color}>
      icon
    </Text>
  )
  const view = mount(
    <ListItem title="Title" {...{ col: '#ab1234' }} icon={icon}>
      <ListItem.Text>More</ListItem.Text>
    </ListItem>
  )
  expect(flat(view.getByText('Title')).color).toBe('#ab1234')
  expect(flat(view.getByTestId('glyph')).color).toBe('#ab1234')
  expect(flat(view.getByText('More')).color).toBe('#ab1234')
})

test('a conditional ListItem follows the active branch for hover feedback', () => {
  const darkOnly: Record<string, boolean> = { dark: true }
  const view = mount(
    <>
      <ListItem.Frame testID="inactive" active={false} forceStyle="hover" />
      <ListItem.Frame testID="active" active forceStyle="hover" />
      <ListItem.Frame testID="no-match" active={darkOnly} forceStyle="hover" />
      <ListItem.Frame
        testID="outlined"
        active={{ native: true }}
        variant="outlined"
        forceStyle="hover"
      />
      <ListItem.Frame
        testID="disabled"
        active={{ native: true }}
        disabled
        forceStyle="hover"
      />
      <ListItem.Frame testID="disabled-plain" active disabled forceStyle="hover" />
      <ListItem.Frame
        testID="off"
        active={{ default: true, native: false }}
        forceStyle="hover"
      />
      <ListItem.Frame
        testID="on"
        active={{ default: false, native: true }}
        forceStyle="hover"
      />
    </>
  )
  const background = (id: string) => flat(view.getByTestId(id)).backgroundColor
  expect(background('inactive')).not.toEqual(background('active'))
  expect(background('off')).toEqual(background('inactive'))
  expect(background('on')).toEqual(background('active'))
  expect(background('no-match')).toEqual(background('inactive'))
  expect(background('outlined')).toEqual('transparent')
  expect(background('disabled')).toEqual(background('disabled-plain'))
})
