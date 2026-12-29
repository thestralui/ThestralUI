import { expect, test } from 'vitest'
import { getTypography } from '@thestralui/ui/styling/typography/typography'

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

test('Kurdish uses cursive spacing for Arabic script and regular spacing for Latin', () => {
  for (const platform of ['ios', 'android', 'web'] as const) {
    const options = { platform, scale: 3.12 }
    for (const language of ['ku-Arab-IQ', 'ckb-IQ']) {
      expect(getTypography('eyebrow', { ...options, language }).letterSpacing).toBe(0)
    }
    for (const language of ['ckb-Latn-IQ', 'ku-Latn']) {
      expect(
        getTypography('eyebrow', { ...options, language }).letterSpacing
      ).toBeCloseTo(0.624)
    }
  }
})

test('enlarged Android Arabic body roles reserve dots without rescaling the type', () => {
  const options = {
    platform: 'android',
    language: 'ar-EG',
    scale: 1.56,
    roles: { label: { leading: 19 / 15 } },
  } as const
  const enlarged = { ...options, largeText: true }
  const label = getTypography('label', enlarged)
  expect(label.size).toBeCloseTo(23.4)
  expect(label.lineHeight).toBeCloseTo(46.8)
  expect(label.style.lineHeight).toBe(label.lineHeight)
  expect(label.textProps.allowFontScaling).toBe(true)
  expect(getTypography('label', options).lineHeight).toBeCloseTo(29.64)
  for (const role of ['eyebrow', 'caption', 'footnote', 'subheadline', 'body'] as const) {
    const regular = getTypography(role, options)
    const large = getTypography(role, { ...enlarged, language: 'ur-Arab' })
    expect(large.lineHeight).toBeCloseTo(regular.size * 2)
    expect(large.size).toBe(regular.size)
  }
  const taller = getTypography('body', { ...enlarged, roles: { body: { leading: 2.2 } } })
  expect(taller.lineHeight).toBeCloseTo(taller.size * 2.2)
  for (const language of ['en', 'he', 'ar-Latn']) {
    expect(getTypography('label', { ...enlarged, language }).lineHeight).toBeCloseTo(
      29.64
    )
  }
  for (const platform of ['ios', 'web'] as const) {
    expect(getTypography('label', { ...enlarged, platform }).lineHeight).toBeCloseTo(
      29.64
    )
  }
  expect(getTypography('caption', enlarged, 'compactTab')).toEqual(
    getTypography('caption', options, 'compactTab')
  )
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

test('large Arabic hero lines keep the descenders of display lettering on Android', () => {
  const options = {
    platform: 'android',
    language: 'ar-EG',
    scale: 1.56,
    roles: { hero: { size: 26, leading: 31 / 26 } },
  } as const
  const enlarged = { ...options, largeText: true }
  const regular = getTypography('hero', options)
  const heading = getTypography('hero', enlarged)
  expect(heading.size).toEqual(regular.size)
  expect(heading.lineHeight).toBeCloseTo(heading.size * 1.55)
  expect(heading.style.lineHeight).toBe(heading.lineHeight)
  expect(heading.textProps.allowFontScaling).toBe(true)
  expect(regular.lineHeight).toBeCloseTo(31 * options.scale)
  expect(getTypography('hero', { ...enlarged, language: 'ar-Latn' }).lineHeight).toBe(
    regular.lineHeight
  )
  expect(getTypography('hero', { ...enlarged, platform: 'ios' }).lineHeight).toBe(
    regular.lineHeight
  )
  expect(
    getTypography('hero', { ...enlarged, roles: { hero: { size: 26, leading: 1.8 } } })
      .lineHeight
  ).toBeCloseTo(heading.size * 1.8)
})

test('Android allows Arabic heading ink beyond its advance without altering the text metrics', () => {
  const options = { platform: 'android', scale: 2.4, largeText: true } as const
  for (const role of ['title', 'display', 'hero'] as const) {
    const base = getTypography(role, options)
    for (const language of ['ar', 'fa-IR', 'ur-Arab']) {
      const heading = getTypography(role, { ...options, language })
      expect(heading.style).toMatchObject({ overflow: 'visible' })
      expect(heading.size).toBe(base.size)
      expect(heading.letterSpacing).toBe(0)
    }
    expect(base.style).not.toHaveProperty('overflow')
    for (const language of ['ar-Latn', 'he']) {
      expect(getTypography(role, { ...options, language }).style).not.toHaveProperty(
        'overflow'
      )
    }
  }
  for (const platform of ['ios', 'web'] as const) {
    const title = getTypography('title', { ...options, platform, language: 'ar' })
    expect(title.style).not.toHaveProperty('overflow')
  }
})

test('Android chip footnotes preserve the Arabic terminal stroke at regular and bold weights', () => {
  for (const boldText of [false, true]) {
    const options = {
      platform: 'android',
      boldText,
      largeText: boldText,
      scale: boldText ? 1.56 : 1,
      roles: { footnote: { size: 12, leading: 16 / 12 } },
    } as const
    const roman = getTypography('footnote', { ...options, language: 'ar-Latn' })
    const arabic = getTypography('footnote', { ...options, language: 'ar-EG' })
    expect(arabic.style).toMatchObject({ overflow: 'visible' })
    expect(arabic.weight).toBe(roman.weight)
    expect(arabic.size).toBe(roman.size)
    expect(arabic.lineHeight).toBe(boldText ? arabic.size * 2 : roman.lineHeight)
    expect(roman.style).not.toHaveProperty('overflow')
    for (const platform of ['ios', 'web'] as const) {
      const label = getTypography('footnote', { ...options, platform, language: 'ar' })
      expect(label.style).not.toHaveProperty('overflow')
    }
  }
})

test('Arabic Android choice labels keep ink outside the line without growing a wrapped control', () => {
  for (const boldText of [false, true]) {
    const options = {
      platform: 'android',
      language: 'ar-EG',
      scale: 2.4,
      boldText,
      largeText: false,
    } as const
    const regular = getTypography('label', options)
    const choice = getTypography('label', options, 'choice')
    expect(choice.style).toEqual({ ...regular.style, overflow: 'visible' })
    expect(choice.textProps).toEqual(regular.textProps)
    expect(regular.style).not.toHaveProperty('overflow')
    for (const alt of [
      { platform: 'ios' },
      { platform: 'web' },
      { language: 'ar-Latn' },
      { language: 'he-IL' },
    ] as const) {
      const other = { ...options, ...alt }
      expect(getTypography('label', other, 'choice')).toEqual(
        getTypography('label', other)
      )
    }
    expect(getTypography('body', options, 'choice')).toEqual(
      getTypography('body', options)
    )
  }
})

test('large Android choices let accents and descenders use the control inset', () => {
  for (const language of ['en-XA', 'hi-IN', 'en-US']) {
    const options = {
      platform: 'android',
      language,
      scale: 1.56,
      largeText: true,
      roles: { label: { leading: 19 / 15 } },
    } as const
    const ordinary = getTypography('label', options)
    const choice = getTypography('label', options, 'choice')
    expect(choice.style).toEqual({ ...ordinary.style, overflow: 'visible' })
    expect(choice.size).toBeCloseTo(23.4)
    expect(choice.lineHeight).toBeCloseTo(29.64)
    expect(choice.textProps).toEqual(ordinary.textProps)
    expect(ordinary.style).not.toHaveProperty('overflow')
    for (const other of [
      { ...options, largeText: false },
      { ...options, platform: 'ios' as const },
      { ...options, platform: 'web' as const },
    ]) {
      expect(getTypography('label', other, 'choice')).toEqual(
        getTypography('label', other)
      )
    }
  }
})

test('inset Android choices protect overhanging marks without narrowing wrapped lines', () => {
  for (const language of ['en-XA', 'ar']) {
    for (const scale of [1.56, 2.4, 3.12]) {
      const options = {
        platform: 'android',
        language,
        scale,
        largeText: scale < 2,
      } as const
      const normal = getTypography('label', options, 'choice')
      const inset = getTypography('label', options, 'insetChoice')
      const { padding, margin } = inset.style
      expect(padding).toBeGreaterThanOrEqual(2)
      expect(margin).toBe(-padding!)
      expect(inset.style).toEqual({
        ...normal.style,
        overflow: 'visible',
        padding,
        margin,
      })
      expect(inset.textProps).toEqual(normal.textProps)
      expect(getTypography('body', options, 'insetChoice')).toEqual(
        getTypography('body', options)
      )
      for (const platform of ['ios', 'web'] as const) {
        const other = { ...options, platform }
        expect(getTypography('label', other, 'insetChoice')).toEqual(
          getTypography('label', other)
        )
      }
    }
  }
})

test('Android large display type keeps adjacent capitals separate without overriding authored tracking', () => {
  const options = {
    platform: 'android',
    largeText: true,
    roles: { display: { size: 21, weight: '700' } },
  } as const
  const display = getTypography('display', options)
  expect(display.letterSpacing).toBe(0)
  expect(display.style.letterSpacing).toBe(0)
  expect(display.size).toBe(21)
  expect(getTypography('display', { ...options, largeText: false }).letterSpacing).toBe(
    -0.4
  )
  expect(getTypography('display', { ...options, platform: 'ios' }).letterSpacing).toBe(
    -0.4
  )
  expect(
    getTypography('display', {
      ...options,
      roles: { display: { letterSpacing: -0.2 } },
    }).letterSpacing
  ).toBe(-0.2)
})

test('Android right-aligned previews allow glyph overhang without changing line metrics', () => {
  for (const name of ['label', 'subheadline', 'eyebrow', 'caption'] as const) {
    const options = {
      platform: 'android',
      language: 'ar',
      scale: 1.56,
      largeText: true,
    } as const
    const ordinary = getTypography(name, options)
    const preview = getTypography(name, options, 'preview')
    expect(ordinary.style).not.toHaveProperty('overflow')
    expect(preview).toEqual({
      ...ordinary,
      style: { ...ordinary.style, overflow: 'visible' },
    })
    for (const alt of [
      { platform: 'ios' },
      { platform: 'web' },
      { language: 'en-XA' },
      { language: 'ar-Latn' },
    ] as const) {
      const other = { ...options, ...alt }
      expect(getTypography(name, other, 'preview')).toEqual(getTypography(name, other))
    }
  }
})
