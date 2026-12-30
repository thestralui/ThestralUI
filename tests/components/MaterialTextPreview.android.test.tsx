import './configure'
import { afterEach, expect, test, vi } from 'vitest'
import { getTypography } from 'thestralui/styling'
import {
  getMaterialChoiceInsets,
  getMaterialTextPreview,
} from '@thestralui/ui/components/surfaces/glass/material-text-preview'

// Each fixture supplies the startup registry of its own simulated activity.
vi.mock(
  '../../packages/thestralui/dist/esm/setup/constants/index.native.js',
  async (load) => ({
    ...(await load<typeof import('thestralui/styling')>()),
    getNativeCapabilities: () => ({
      platform: 'android',
      modules: (globalThis as any).expo.modules,
    }),
  })
)
afterEach(() => vi.unstubAllGlobals())

test('a reading preview resolves text and line independently and retains native scaling', () => {
  const previewTextSp = vi.fn().mockReturnValueOnce(40).mockReturnValueOnce(54)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { previewTextSp } } })
  const label = getMaterialTextPreview({ size: 15, leading: 19 / 15 }, 3.12)
  expect(previewTextSp.mock.calls[0][0]).toBeCloseTo(46.8)
  expect(previewTextSp.mock.calls[1][0]).toBeCloseTo(59.28)
  const token = getTypography('label', { platform: 'android', roles: { label } })
  expect(token.size).toBe(40)
  expect(token.lineHeight).toBe(54)
  expect(token.textProps.allowFontScaling).toBe(true)
  expect(token.textProps.maxFontSizeMultiplier).toBe(0)
})

test('a smaller preview preserves larger system type and unavailable hosts keep the original roles', () => {
  const role = { size: 12, leading: 16 / 12 }
  vi.stubGlobal('expo', { modules: {} })
  expect(getMaterialTextPreview(role, 3.12)).toBeUndefined()
  const previewTextSp = vi.fn().mockReturnValueOnce(9).mockReturnValueOnce(12)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { previewTextSp } } })
  expect(getMaterialTextPreview(role, 1.25)).toEqual(role)
  expect(getMaterialTextPreview(role, Number.NaN)).toBeUndefined()
  expect(previewTextSp).toHaveBeenCalledTimes(2)
})

test('outlined marks share the existing choice inset without changing its total', () => {
  const choiceInkOffset = vi.fn()
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { choiceInkOffset } } })
  const options = {
    platform: 'android',
    language: 'ar-EG',
    scale: 2.4,
    boldText: true,
    roles: { label: { leading: 19 / 15 } },
  } as const
  const role = getTypography('label', options, 'insetChoice')
  const inset = role.style.padding!
  for (const amount of [7 / 2.625, -5 / 2.625, 12, -12]) {
    choiceInkOffset.mockReturnValueOnce(amount)
    const change = getMaterialChoiceInsets('أرقام', role)!
    expect(change.paddingTop + change.paddingBottom).toBeCloseTo(2 * inset)
    expect(Math.sign(change.paddingTop - inset)).toBe(Math.sign(amount))
    expect(Math.min(change.paddingTop, change.paddingBottom)).toBeGreaterThanOrEqual(0)
    expect(role.style.margin).toBe(-inset)
  }
  expect(choiceInkOffset).toHaveBeenCalledWith('أرقام', {
    size: 36,
    family: 'sans-serif',
    weight: '800',
    lineHeight: 45.6,
    maxFontSizeMultiplier: 0,
  })
  const plain = getTypography('label', options)
  expect(getMaterialChoiceInsets('أرقام', plain)).toBeUndefined()
  expect(getMaterialChoiceInsets('', role)).toBeUndefined()
  expect(choiceInkOffset).toHaveBeenCalledTimes(4)
  for (const value of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
    choiceInkOffset.mockReturnValueOnce(value)
    expect(getMaterialChoiceInsets('أرقام', role)).toBeUndefined()
  }
  vi.stubGlobal('expo', { modules: {} })
  expect(getMaterialChoiceInsets('أرقام', role)).toBeUndefined()
})

test('a clipped descender can use a taller line without increasing a single row', () => {
  const choiceInkOffset = vi.fn().mockReturnValue(-6 / 2.625)
  const extendLineSp = vi.fn().mockReturnValue(49.1)
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { choiceInkOffset, extendLineSp } },
  })
  const token = getTypography(
    'label',
    {
      platform: 'android',
      scale: 2.4,
      language: 'ar',
      roles: { label: { leading: 19 / 15 } },
    },
    'insetChoice'
  )
  const metrics = getMaterialChoiceInsets('آسيوي', token)!
  expect(extendLineSp).toHaveBeenCalledWith(token.lineHeight, 12 / 2.625)
  expect(metrics.lineHeight).toBe(49.1)
  expect(
    metrics.marginTop! +
      metrics.marginBottom! +
      metrics.paddingTop +
      metrics.paddingBottom
  ).toBeCloseTo(-12 / 2.625)
  extendLineSp.mockReturnValue(NaN)
  expect(getMaterialChoiceInsets('آسيوي', token)).not.toHaveProperty('lineHeight')
  extendLineSp.mockClear()
  expect(
    getMaterialChoiceInsets('آسيوي', { ...token, maxFontSizeMultiplier: 1.1 })
  ).not.toHaveProperty('lineHeight')
  choiceInkOffset.mockReturnValue(4 / 2.625)
  expect(getMaterialChoiceInsets('أرقام', token)).not.toHaveProperty('lineHeight')
  expect(extendLineSp).not.toHaveBeenCalled()
})
