import { expect, test } from 'vitest'
import { getTypography } from './typography'

test('a native control and an RN label share one base size, family, weight and scaling curve', () => {
  const type = getTypography('label', {
    platform: 'ios',
    scale: 1.25,
    bodyFamily: 'Avenir Next',
  })
  expect(type.style).toMatchObject({
    fontFamily: 'Avenir Next',
    fontSize: type.size,
    fontWeight: type.weight,
    lineHeight: type.lineHeight,
  })
  expect(type.size).toBe(18.75)
  expect(type.textProps).toEqual({
    dynamicTypeRamp: 'subheadline',
    allowFontScaling: true,
    maxFontSizeMultiplier: 0,
  })
  const android = getTypography('label', { platform: 'android', wide: true })
  expect(android.materialRole).toBe('labelLarge')
  expect(android.size).toBe(15)
})

test('wide web maps semantic roles to root-relative lengths and the chosen theme family', () => {
  const type = getTypography('display', {
    platform: 'web',
    wide: true,
    headingFamily: 'Editorial',
  })
  expect(type.size).toBe(36)
  expect(type.style.fontSize).toBe('2.25rem')
  expect(type.style.fontFamily).toBe('Editorial')
  expect(type.style.lineHeight).toBe('2.7rem')
  expect(
    getTypography('caption', {
      platform: 'ios',
      roles: { caption: { maxFontSizeMultiplier: 2 } },
    }).textProps.maxFontSizeMultiplier
  ).toBe(2)
})

test('Android Fabric measures intermediate weights on its default face and named faces keep their family', () => {
  const options = { platform: 'android' as const }
  const label = getTypography('label', options)
  expect(label.family).toBe('sans-serif')
  expect(label.style).toMatchObject({ fontFamily: undefined, fontWeight: '600' })
  expect(label.style).not.toHaveProperty('fontVariationSettings')
  expect(getTypography('display', options).style.fontWeight).toBe('800')
  expect(
    getTypography('label', { ...options, bodyFamily: 'Bundled Sans' }).style.fontFamily
  ).toBe('Bundled Sans')
  expect(getTypography('label', { platform: 'ios' }).style.fontFamily).toBe('System')
})

test('Arabic text keeps its cursive joins at the same size on every renderer', () => {
  for (const platform of ['ios', 'android', 'web'] as const) {
    const options = { platform, scale: 3.12 }
    const badge = getTypography('eyebrow', { ...options, language: 'ar' })
    expect(badge.size).toBeCloseTo(34.32)
    expect(badge.letterSpacing).toBe(0)
    expect(
      getTypography('eyebrow', { ...options, language: 'fa-IR' }).letterSpacing
    ).toBe(0)
    expect(
      getTypography('eyebrow', { ...options, language: 'ar-Latn' }).letterSpacing
    ).toBeCloseTo(0.624)
  }
})

test('UIKit compact tab captions preserve the icon area under both preview and system scaling', () => {
  const options = { platform: 'ios' as const }
  const standard = getTypography('caption', options, 'compactTab')
  expect(standard.size).toBe(12)
  expect(standard.size * standard.textProps.maxFontSizeMultiplier).toBeCloseTo(14)
  const enlarged = getTypography('caption', { ...options, scale: 3.12 }, 'compactTab')
  expect(enlarged.size).toBe(14)
  expect(enlarged.textProps.maxFontSizeMultiplier).toBe(1)
  expect(getTypography('caption', { ...options, scale: 3.12 }).size).toBeCloseTo(37.44)
})

test('compact Material and browser bars enlarge localized captions within each destination', () => {
  const material = getTypography('caption', { platform: 'android' }, 'compactTab')
  expect(material.size).toBe(12)
  expect(material.textProps).toMatchObject({
    allowFontScaling: true,
    maxFontSizeMultiplier: 1.5,
  })
  const scale = 3.12
  const enlarged = getTypography('caption', { platform: 'android', scale }, 'compactTab')
  expect(enlarged.size).toBe(18)
  expect(enlarged.textProps.maxFontSizeMultiplier).toBe(1)
  const browser = getTypography('caption', { platform: 'web', scale }, 'compactTab')
  expect(browser.style.fontSize).toBe('1.125rem')
  for (const platform of ['web', 'android'] as const) {
    expect(getTypography('caption', { platform, scale }).size).toBeCloseTo(37.44)
  }
})

test('Bold Text increases the authored native weight while preserving the Dynamic Type curve and size', () => {
  for (const role of ['body', 'label', 'display'] as const) {
    const standard = getTypography(role, { platform: 'ios' })
    const bold = getTypography(role, { platform: 'ios', boldText: true })
    expect(Number(bold.weight)).toBe(Math.min(900, Number(standard.weight) + 200))
    expect(bold.style.fontWeight).toBe(bold.weight)
    expect(bold.textProps.dynamicTypeRamp).toBe(standard.textProps.dynamicTypeRamp)
    expect(bold.size).toBe(standard.size)
  }
})
