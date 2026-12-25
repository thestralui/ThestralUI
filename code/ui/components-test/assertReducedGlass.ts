import { expect } from 'vitest'
import type { loadGlass } from './glassNativeFixture'

export function assertReducedGlass(
  { find, style, tintLayers }: Awaited<ReturnType<typeof loadGlass>>,
  surface: string,
  background: string
) {
  expect(find('GlassView')).toHaveLength(0)
  expect(find('GlassContainer')).toHaveLength(0)
  const frames = find('BlurView')
  expect(frames).toHaveLength(2)
  for (const [index, host] of frames.entries()) {
    expect(host.props.testID).toBe(index === 0 ? 'outer' : 'inner')
    expect(host.props.intensity).toBe(0)
    expect(host.props.blurTarget).toBeUndefined()
    if (process.env.TEST_NATIVE_PLATFORM === 'android')
      expect(host.props.blurMethod).toBe('none')
    expect(style(tintLayers(host)[0])).toMatchObject({
      backgroundColor: index === 0 ? surface : background,
      pointerEvents: 'none',
    })
  }
}
