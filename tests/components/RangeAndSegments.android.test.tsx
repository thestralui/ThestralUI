import './rangeAndSegmentContracts'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, MessageProvider, ThestralUIProvider } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([
  {
    name: 'range',
    initial: '[0,100]',
    first: '[2.2,100]',
    accepted: '[2,100]',
    next: '[4,100]',
  },
  {
    name: 'multi-select',
    initial: '["two"]',
    first: '["one","two"]',
    accepted: '["two","one"]',
    next: '["one"]',
  },
])(
  '$name keeps the next queued Material edit only after an accepted proposal',
  async ({ name, initial, first, accepted, next }) => {
    const change = vi.fn()
    const field = (id: string, controlled = false) => (
      <ThestralUIProvider config={config}>
        {name === 'range' ? (
          <Slider
            native
            testID={id}
            step={2}
            {...(controlled ? { value: [0, 100] } : { defaultValue: [0, 100] })}
            onValueChange={change}
          />
        ) : (
          <ToggleGroup
            native
            testID={id}
            type="multiple"
            {...(controlled ? { value: ['two'] } : { defaultValue: ['two'] })}
            onValueChange={change}
          >
            <ToggleGroup.Item value="one">One</ToggleGroup.Item>
            <ToggleGroup.Item value="two">Two</ToggleGroup.Item>
          </ToggleGroup>
        )}
      </ThestralUIProvider>
    )
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(field('first'))
    })
    try {
      const host = () =>
        tree.root.find((node) => String(node.type) === 'MaterialInputView')
      const current = () => host().props.configuration
      const send = (
        stepContext: string,
        previousValue: string,
        value: string,
        listener = host().props.onInputChange
      ) =>
        act(async () =>
          listener({
            nativeEvent: { stepContext, previousValue, value, inputID: 'first' },
          })
        )
      const original = current().stepContext
      const listener = host().props.onInputChange
      await send(original, initial, first)
      expect(current().value).toBe(accepted)
      expect(current().stepContext).not.toBe(original)
      await send(original, initial, next)
      expect(change).toHaveBeenCalledTimes(1)
      await send(original, first, initial, name === 'range' ? listener : undefined)
      expect(current().value).toBe(initial)
      expect(change.mock.calls).toEqual([[JSON.parse(accepted)], [JSON.parse(initial)]])

      await act(async () => tree.update(field('other')))
      await act(async () => tree.update(field('first')))
      await send(original, initial, first)
      expect(change).toHaveBeenCalledTimes(2)
    } finally {
      await act(async () => tree.unmount())
    }
    await act(async () => {
      tree = create(field('first', true))
    })
    try {
      const host = tree.root.find((node) => String(node.type) === 'MaterialInputView')
      const { stepContext } = host.props.configuration
      const send = (previousValue: string, value: string) =>
        act(async () =>
          host.props.onInputChange({ nativeEvent: { stepContext, previousValue, value } })
        )
      await send(initial, first)
      expect(host.props.configuration.value).toBe(initial)
      await send(first, next)
      expect(change).toHaveBeenCalledTimes(3)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('Material range thumb names follow indices, including unnamed and missing parts', async () => {
  const field = (value: number[], last: string) => (
    <ThestralUIProvider config={config}>
      <MessageProvider
        messages={{
          'slider.minimum': 'Bas',
          'slider.maximum': 'Haut',
          'slider.value': '{index} sur {total}',
        }}
      >
        <Slider native aria-label="Budget" value={value}>
          <>
            <Slider.Thumb index={value.length - 1} aria-label={last} />
            <Slider.Thumb index={0} accessibilityLabel="Départ" />
          </>
        </Slider>
      </MessageProvider>
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(field([10, 90], ''))
  })
  try {
    const current = () =>
      tree.root.findByType('MaterialInputView' as never).props.configuration
    expect(current()).toMatchObject({ label: 'Budget', thumbLabels: ['Départ', 'Haut'] })
    await act(async () => tree.update(field([10, 40, 90], 'Fin')))
    expect(current().thumbLabels).toEqual(['Départ', '2 sur 3', 'Fin'])
    await act(async () => tree.update(field([10, 40, 90], 'Arrivée')))
    expect(current().thumbLabels).toEqual(['Départ', '2 sur 3', 'Arrivée'])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a locked Material endpoint rejects edits without blocking its sibling', async () => {
  const change = vi.fn()
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Slider native defaultValue={[20, 80]} onValueChange={change}>
            <Slider.Thumb index={0} disabled />
            <Slider.Thumb index={1} />
          </Slider>
        </ThestralUIProvider>
      )
    })
    const host = tree.root.findByType('MaterialInputView' as never)
    const send = (value: string) =>
      act(async () =>
        host.props.onInputChange({
          nativeEvent: {
            stepContext: host.props.configuration.stepContext,
            previousValue: host.props.configuration.value,
            value,
          },
        })
      )
    await send('[25,80]')
    expect(change).not.toHaveBeenCalled()
    await send('[20,85]')
    expect(change).toHaveBeenCalledExactlyOnceWith([20, 85])
  } finally {
    await act(async () => tree?.unmount())
  }
})
