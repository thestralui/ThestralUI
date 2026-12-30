// a user config that calls createThestralUI itself, bundled by bundleConfig with
// thestralui/styling left external: the esm import in bundleConfig evaluates it
// against the esm build of core while the compiler host requires the cjs
// build, so the config parses inside a different core module instance than
// the one extraction reads from.
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI } from 'thestralui/styling'

export default createThestralUI({
  ...defaultConfig,
  media: {
    ...defaultConfig.media,
    sm: { maxWidth: 4321 },
  },
})
