import { stylePropsTextOnly, validStyles } from '../helpers'

import type { StaticConfig } from '../types/types'
import { textStaticConfig } from '../textStaticConfig'

/**
 * The static configs for the regular-ThestralUI `html` namespace (see the
 * generated `html.tsx`, which spreads these instead of `viewStaticConfig` /
 * `textStaticConfig`).
 *
 * html.* hosts used to spread those two configs, so on web they carried
 * `is_View` / `is_Text` and the design-system rules behind those classes
 * (`display: flex` / `display: inline`) beat the browser stylesheet:
 * `html.p`, `html.h1`..`html.h6` and `html.pre` rendered inline. These configs
 * carry `isDOM` instead, which `getSplitStyles` maps to the `is_DOM` host
 * class, whose `:where()` reset (see `htmlReset.ts`) never sets `display` and
 * leaves it to the browser.
 *
 * The text-backed config keeps `isText` and the text variants: that flag also
 * drives font classes, the `inText` ancestor channel and the dev-only raw
 * string warning, all of which still apply to real text elements. Only the
 * emitted host class changed.
 */
export const htmlStaticConfig: StaticConfig = {
  acceptsClassName: true,
  isDOM: true,
  validStyles,
}

export const htmlTextStaticConfig: StaticConfig = {
  acceptsClassName: true,
  isDOM: true,
  isText: true,
  inlineProps: textStaticConfig.inlineProps,
  variants: textStaticConfig.variants,
  validStyles: {
    ...validStyles,
    ...stylePropsTextOnly,
  },
}

// Keep the literal tag at the DOM boundary. Browser hosts and the complete
// html namespace share the same display name, reset flags and text defaults.
export function htmlHostConfig(
  base: StaticConfig,
  name: string,
  options?: Pick<StaticConfig, 'isInput' | 'defaultProps'>,
  component = name
): StaticConfig {
  return {
    ...base,
    Component: component as unknown as StaticConfig['Component'],
    displayName: name,
    ...options,
  }
}
