import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Dimensions } from 'react-native'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (original) => {
  const native = await original<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'ios' },
    I18nManager: { isRTL: false },
    processColor: (color: string) => color,
  }
})

test('the native gauge owns its labels and receives full width for every track variant', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree: ReturnType<typeof create> | undefined
  try {
    const { Gauge } =
      await import('@thestralui/ui/components/data-display/gauge/gauge.parts.native')
    const element = (variant: 'linear' | 'capacity' | 'circular') => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <Gauge label="Cashback" value={1} max={1} variant={variant} />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(element('circular'))
    })
    const mounted = tree!
    const track = () => mounted.root.findByType('GaugeTrackView' as any)
    const initial = track()
    expect(initial.props.configuration.scheme).toBeUndefined()
    expect(initial.props.controlAccent).toBeUndefined()
    const heights = { circular: 78, linear: 34, capacity: 38 }
    expect(initial.props.style).toEqual({
      alignSelf: 'stretch',
      minHeight: heights.circular,
    })
    expect(initial.props.configuration).toMatchObject({
      fraction: 1,
      label: 'Cashback',
      currentValueLabel: '100%',
    })
    expect(mounted.root.findAllByType('Text' as any)).toHaveLength(0)
    for (const variant of ['linear', 'circular', 'capacity'] as const) {
      await act(async () => {
        mounted.update(element(variant))
      })
      expect(track()).toBe(initial)
      expect(track().props.style).toEqual({
        alignSelf: 'stretch',
        minHeight: heights[variant],
      })
      expect(track().props.configuration.variant).toBe(variant)
    }
    // Dynamic Type scales both linear tracks and only the circular gauge's label.
    const screen = { ...Dimensions.get('window'), fontScale: 2 }
    const dimensions = vi.spyOn(Dimensions, 'get').mockReturnValue(screen)
    try {
      const enlarged = { circular: 102, linear: 68, capacity: 76 }
      for (const variant of ['linear', 'circular', 'capacity'] as const) {
        await act(async () => {
          mounted.update(element(variant))
        })
        expect(track().props.style).toEqual({
          alignSelf: 'stretch',
          minHeight: enlarged[variant],
        })
      }
    } finally {
      dimensions.mockRestore()
    }
  } finally {
    await act(async () => tree?.unmount())
  }
})

test('a gauge group lays out all readings in one SwiftUI host with independent labels', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const { GaugeGroup } =
    await import('@thestralui/ui/components/data-display/gauge/gauge.parts.native')
  let tree: ReturnType<typeof create> | undefined
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <GaugeGroup
            spacing={16}
            minHeight={210}
            direction="rtl"
            readings={[
              {
                value: 10,
                max: 20,
                label: 'Capacity',
                variant: 'capacity',
                testID: 'space',
              },
              {
                value: 12,
                max: 10,
                label: 'Progress',
                variant: 'circular',
                valueLabel: 'Complete',
              },
            ]}
          />
        </ThestralUIProvider>
      )
    })
    const tracks = tree!.root.findAllByType('GaugeTrackView' as any)
    expect(tracks).toHaveLength(1)
    expect(tracks[0].props.configuration).toMatchObject({
      direction: 'rtl',
      spacing: 16,
      minHeight: 210,
      readings: [
        {
          label: 'Capacity',
          fraction: 0.5,
          variant: 'capacity',
          currentValueLabel: '50%',
          testID: 'space',
        },
        {
          label: 'Progress',
          fraction: 1,
          variant: 'circular',
          currentValueLabel: 'Complete',
        },
      ],
    })
    expect(tracks[0].props.accessible).toBe(false)
    expect(tracks[0].props.accessibilityElementsHidden).toBeUndefined()
    expect(tree!.root.findAllByType('Text' as any)).toHaveLength(0)
  } finally {
    await act(async () => tree?.unmount())
  }
})
