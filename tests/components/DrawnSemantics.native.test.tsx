import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { Progress, ToggleGroup, Accordion } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

function scene(node: React.ReactNode) {
  return render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {node}
    </ThestralUIProvider>
  )
}

test('drawn progress is a screen reader element by default', () => {
  const page = scene(<Progress testID="meter" value={42} />)
  expect(page.getByTestId('meter').props.accessible).toBe(true)
})

test('fractional progress retains the same fraction in the label and transform', () => {
  const label = vi.fn(() => '25%')
  const page = scene(
    <Progress testID="meter" value={0.25} max={1} getValueLabel={label}>
      <Progress.Indicator testID="fill" />
    </Progress>
  )
  fireEvent(page.getByTestId('meter'), 'layout', {
    nativeEvent: { layout: { width: 100 } },
  })
  expect(label).toHaveBeenCalledWith(0.25, 1)
  expect(
    Object.assign({}, ...[page.getByTestId('fill').props.style].flat(Infinity)).transform
  ).toContainEqual({ translateX: -175 })
})

test.each(['multiple', 'single'] as const)(
  'drawn %s toggle group exposes selected state',
  (type) => {
    const page = scene(
      <ToggleGroup type={type} defaultValue={type === 'single' ? 'a' : ['a']}>
        <ToggleGroup.Item value="a" testID="a">
          <Text>A</Text>
        </ToggleGroup.Item>
        <ToggleGroup.Item value="b" testID="b">
          <Text>B</Text>
        </ToggleGroup.Item>
      </ToggleGroup>
    )
    for (const id of ['a', 'b']) {
      const props = page.getByTestId(id).props
      expect(props.accessibilityState?.selected ?? props['aria-selected']).toBe(
        id === 'a'
      )
    }
  }
)

test('a drawn accordion heading does not group the disclosure into a Text host', () => {
  const page = scene(
    <Accordion type="single">
      <Accordion.Item value="section">
        <Accordion.Header testID="heading">
          <Accordion.Trigger testID="expand">
            <Text>Details</Text>
          </Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
    </Accordion>
  )
  const header = page.getByTestId('heading')
  expect(header.type).toBe('View')
  expect(header.props.accessible).not.toBe(true)
  expect(page.getByTestId('expand').props['aria-expanded']).toBe(false)
})

test('a native heading keeps inline text separate from its pressable trigger', () => {
  const page = scene(
    <Accordion type="single">
      <Accordion.Item value="section">
        <Accordion.Header testID="row">
          <>{0} questions</>
          <Accordion.Trigger testID="open">
            <Text>Open</Text>
          </Accordion.Trigger>
        </Accordion.Header>
      </Accordion.Item>
    </Accordion>
  )
  expect(page.getByText('0 questions')).toBeTruthy()
  expect(page.getByTestId('open').props['aria-expanded']).toBe(false)
  fireEvent.press(page.getByTestId('open'))
  expect(page.getByTestId('open').props['aria-expanded']).toBe(true)
})
