import { animationsCSS } from './animations'
import {
  defaultSizing,
  fonts,
  media,
  settings,
  shorthands,
  sizingTokens,
} from '@thestralui/presets/v6-base'
import { createThestralUI } from 'thestralui'

/**
 * A narrowed config, which is the whole CSS-size lever the mode gives an app.
 * The v6 default pack ships 128 themes and 306 color tokens; this starter
 * declares the two themes and the handful of color tokens it actually uses, and
 * that difference is most of the transferred cost of a zero-runtime build.
 *
 * The CSS animation driver is required: rule 5 rejects any driver whose
 * outputStyle is not 'css', because every other driver needs the component
 * animation runtime this mode removes.
 */
const colorTokens = {
  ink: '#0a0a0a',
  paper: '#fafafa',
  accent: '#2563eb',
  accentSoft: '#dbeafe',
  muted: '#71717a',
}

const themes = {
  light: {
    background: colorTokens.paper,
    backgroundStrong: '#ffffff',
    color: colorTokens.ink,
    colorMuted: colorTokens.muted,
    borderColor: '#e4e4e7',
    accent: colorTokens.accent,
    accentSoft: colorTokens.accentSoft,
  },
  dark: {
    background: colorTokens.ink,
    backgroundStrong: '#18181b',
    color: colorTokens.paper,
    colorMuted: colorTokens.muted,
    borderColor: '#27272a',
    accent: '#60a5fa',
    accentSoft: '#1e3a8a',
  },
}

// The dashboard uses literal dimensions. Its Sheet and Button island uses
// the standard sizing and spacing scales alongside the theme colors.
export const config = createThestralUI({
  media,
  shorthands,
  fonts,
  settings,
  sizing: defaultSizing,
  themes,
  tokens: { color: colorTokens, ...sizingTokens },
  animations: animationsCSS,
})

export default config

export type Conf = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}
}
