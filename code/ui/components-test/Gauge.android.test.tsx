import { act } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { loadGlass } from './glassNativeFixture'

test('Android meters draw finite progress and expose the same fraction to the integer reader range', async () => {
  const limit = Number.MAX_VALUE
  const cases = [
    [-limit, limit, -limit, 0],
    [-limit, limit, 0, 50],
    [-limit, limit, limit, 100],
    [-0.5, 0.5, 0.25, 75],
    [0, Number.MIN_VALUE * 4, Number.MIN_VALUE, 25],
    [0, 4, 3, 75],
  ]
  const scene = await loadGlass({}, 'light', undefined, async () => {
    const { Gauge } = await import('@thestralui/glass/native')
    return cases.map(([min, max, value], index) => (
      <Gauge
        key={index}
        min={min}
        max={max}
        value={value}
        label="Capacity"
        testID={String(index)}
      />
    ))
  })
  try {
    const hosts = scene
      .find('View')
      .filter((view) => view.props.accessibilityRole === 'progressbar')
    expect(hosts).toHaveLength(cases.length)
    for (const [index, host] of hosts.entries()) {
      const { min, max, now, text } = host.props.accessibilityValue
      const percent = cases[index][3]
      const fills = host.findAll(
        (child) => String(child.type) === 'View' && scene.style(child).height === '100%'
      )
      expect(fills).toHaveLength(1)
      expect(scene.style(fills[0]).width).toBe(percent + '%')
      expect(text).toBe(
        new Intl.NumberFormat(undefined, { style: 'percent' }).format(percent / 100)
      )
      for (const n of [min, now, max]) expect(n | 0).toBe(n)
      expect((now - min) / (max - min)).toBe(percent / 100)
    }
    expect(hosts.at(-1)!.props.accessibilityValue).toMatchObject({
      min: 0,
      max: 4,
      now: 3,
    })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('Android meter focus clears the RTL label without consuming its text column', async () => {
  const scene = await loadGlass({}, 'dark', undefined, async () => {
    const { Gauge } = await import('@thestralui/glass/native')
    return (
      <Gauge
        direction="rtl"
        label="تقدّم الاسترداد النقدي"
        valueLabel="جاهز للتأكيد"
        value={2}
        max={3}
        testID="cashback"
      />
    )
  })
  try {
    const meters = scene.find('View').filter((view) => view.props.testID === 'cashback')
    expect(meters).toHaveLength(1)
    const style = scene.style(meters[0])
    expect(style.direction).toBe('rtl')
    expect(meters[0].props.accessibilityValue).toEqual({
      min: 0,
      now: 2,
      max: 3,
      text: 'جاهز للتأكيد',
    })
    for (const edge of ['Left', 'Right', 'Top', 'Bottom']) {
      const gap = style['padding' + edge] ?? style.padding
      expect(gap).toBeGreaterThan(4)
      expect(style['margin' + edge] ?? style.margin).toBe(-gap)
    }
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
