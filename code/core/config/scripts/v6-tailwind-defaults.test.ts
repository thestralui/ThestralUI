import { describe, expect, test } from 'bun:test'

import { tailwindColors } from '../../../../packages/content/themes/src/tailwind-colors'
import {
  tailwindFontSize,
  tailwindLineHeight,
  tailwindRadius,
  tailwindSize,
  tailwindSource,
  tailwindSpace,
} from '../../../../packages/content/presets/src/v6-tailwind-scales.generated'
import {
  COLOR_HELPERS_VERSION,
  TAILWIND_VERSION,
  convertColorsToSrgb,
  createDefaultTables,
  readPinnedTailwindSource,
  sourceChecksum,
} from '../../../../repo/build/content/tailwind-scales'

describe('v6 Tailwind defaults provenance', () => {
  test('the generated metadata matches both exact canonical toolchain inputs', () => {
    const source = readPinnedTailwindSource()
    expect<Record<string, string>>(tailwindSource).toEqual({
      tailwindVersion: TAILWIND_VERSION,
      colorConverter: `@csstools/color-helpers@${COLOR_HELPERS_VERSION}`,
      checksum: sourceChecksum(source),
    })
  })

  test('the generated palette is derived from the pinned color source', () => {
    const source = readPinnedTailwindSource()
    expect<Record<string, string | number>>(tailwindColors).toEqual(
      convertColorsToSrgb(source.colors)
    )
  })

  test('every scalar table is derived from the pinned theme source', () => {
    const source = readPinnedTailwindSource()
    const generated = createDefaultTables(source.themeCss)
    expect<Record<string, string | number>>(tailwindSpace).toEqual(generated.space)
    expect<Record<string, string | number>>(tailwindSize).toEqual(generated.size)
    expect<Record<string, string | number>>(tailwindRadius).toEqual(generated.radius)
    expect<Record<string, string | number>>(tailwindFontSize).toEqual(generated.fontSize)
    expect<Record<string, string | number>>(tailwindLineHeight).toEqual(
      generated.lineHeight
    )
  })

  test('token categories stay finite and semantically distinct', () => {
    expect(tailwindSpace).not.toBe(tailwindSize)
    for (const table of [tailwindSpace, tailwindSize]) {
      expect(table).toHaveProperty('px', 1)
      expect(table).toHaveProperty('4', 16)
      expect(table).toHaveProperty('24', 96)
      expect(table).toHaveProperty('96', 384)
    }
    expect(tailwindSpace).toHaveProperty('-24', -96)
    expect(tailwindSize).not.toHaveProperty('-24')
    expect(tailwindSpace['0.5']).toBe(2)
    expect(tailwindSpace['0-5']).toBe(2)
    expect(tailwindSize['0.5']).toBe(2)
    expect(tailwindSpace).not.toHaveProperty('0.25')
    expect(tailwindSpace).not.toHaveProperty('13')
    expect(tailwindRadius).toHaveProperty('lg', 8)
    expect(tailwindFontSize).toHaveProperty('base', 16)
    expect(tailwindLineHeight).toHaveProperty('base', 24)
    expect(tailwindColors).toHaveProperty('blue-500', '#2b7fff')
  })
})
