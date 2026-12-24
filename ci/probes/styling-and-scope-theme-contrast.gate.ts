import { isDeepStrictEqual } from 'node:util'
import type { Violation } from '../../scripts/lib/exceptions'
import type { Gate } from './run'
import {
  resolveToken,
  shippedPacks,
  themeValues,
  type ThemePack,
} from './styling-and-scope-themes'

const pairs = [
  ['color', 'background', 4.5],
  ['color-hover', 'background-hover', 4.5],
  ['color', 'background-active', 4.5],
  ['placeholder-color', 'background', 4.5],
  ['accent-color', 'accent-background', 4.5],
  ['color-focus', 'background', 3],
  ['outline-color', 'background', 3],
  ['border-color', 'background', 3],
  ['border-color-disabled', 'background', 3],
] as const

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((channel) => {
    const unit = channel / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function paintedColor(foreground: number[], background: number[]) {
  const alpha = foreground[3] / 255
  return foreground.slice(0, 3).map((v, i) => v * alpha + background[i] * (1 - alpha))
}

export default {
  name: 'styling-and-scope-theme-contrast',
  description:
    'Enforce WCAG text, muted, status, accent, focus and border contrast for shipped theme packs.',
  async run() {
    const packs: ThemePack[] = []
    const violations: Violation[] = []
    let themes = 0
    let evaluated = 0
    for (const pack of await shippedPacks()) {
      if (
        packs.some(
          (other) =>
            isDeepStrictEqual(other.themes, pack.themes) &&
            isDeepStrictEqual(other.tokens.color, pack.tokens.color)
        )
      )
        continue
      packs.push(pack)
      const failures = new Map<string, string[]>()
      for (const scheme of ['light', 'dark']) {
        for (const status of ['red', 'green', 'yellow']) {
          const name = scheme + '_' + status
          if (!Object.hasOwn(pack.themes, name))
            violations.push({
              path: pack.path,
              rule: 'status-theme',
              snippet: 'missing status theme ' + name,
            })
        }
      }
      for (const name of Object.keys(pack.themes)) {
        themes++
        const values = themeValues(pack, name)
        const color = (key: string) => {
          const value = resolveToken(pack.tokens, 'color', key, values)
          const rgba = typeof value === 'string' ? Bun.color(value, '[rgba]') : null
          if (!rgba) throw Error('invalid computed color ' + value)
          return { value, rgba }
        }
        // ThestralUI supplies status via red, green and yellow subthemes. Each
        // role also inherits its parent's values when a component omits them.
        for (const [foreground, background, minimum] of pairs) {
          evaluated++
          try {
            const fg = color(foreground)
            const bg = color(background)
            let ground: number[] = bg.rgba
            if (ground[3] !== 255) {
              const layers = [ground]
              const parts = name.split('_')
              if (background === 'background') parts.pop()
              while (parts.length && layers[layers.length - 1][3] !== 255) {
                const parent = parts.join('_')
                parts.pop()
                if (!Object.hasOwn(pack.themes[parent] ?? {}, 'background')) continue
                const value = resolveToken(
                  pack.tokens,
                  'color',
                  'background',
                  themeValues(pack, parent)
                )
                const rgba = typeof value === 'string' ? Bun.color(value, '[rgba]') : null
                if (!rgba) throw Error('invalid canvas ' + value)
                layers.push(rgba)
              }
              const canvas = layers.pop()!
              if (canvas[3] !== 255)
                throw Error('translucent background without an opaque canvas')
              ground = layers.reduceRight(
                (under, layer) => paintedColor(layer, under),
                canvas
              )
            }
            const a = luminance(paintedColor(fg.rgba, ground))
            const b = luminance(ground)
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
            if (ratio >= minimum) continue
            const pair = `${foreground}/${background} ${fg.value} on ${bg.value} = ${ratio.toFixed(3)}:1 < ${minimum}:1`
            const aliases = failures.get(pair) ?? []
            aliases.push(name)
            failures.set(pair, aliases)
          } catch (error) {
            violations.push({
              path: pack.path,
              rule: 'contrast-input',
              snippet: `${name} ${foreground}/${background} ${(error as Error).message}`,
            })
          }
        }
      }
      for (const [pair, names] of failures) {
        // Pin every affected alias and both values. A new failure, even on a
        // shared color, or a deterioration of an allowed pair needs review.
        violations.push({
          path: pack.path,
          rule: 'wcag-contrast',
          snippet: names.sort().join(', ') + ' ' + pair,
        })
      }
    }
    return {
      violations,
      notes: [
        `${evaluated} role pairs across ${themes} named themes in ${packs.length} distinct packs.`,
      ],
    }
  },
} satisfies Gate
