import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

import { getBundledConfig } from '../../static/src/extractor/bundleConfig'

test('the same native config resolves the Glass control target for each device platform', async () => {
  const root = mkdtempSync(join(import.meta.dirname, 'native-config-'))
  try {
    const config = join(root, 'thestralui.config.cjs')
    writeFileSync(
      config,
      `const { defaultConfig } = require('@thestralui/config/v6')
const { minimumControlSize } = require('@thestralui/glass/native')
const { Platform } = require('react-native')
module.exports = {
  ...defaultConfig,
  tokens: {
    ...defaultConfig.tokens,
    minWidth: {
      ...defaultConfig.tokens.minWidth,
      controlTarget: minimumControlSize,
      platformTarget: Platform.select({ android: 48, ios: 44, default: 0 }),
    },
  },
}
`
    )
    const sizes = []
    // Keep a single project root and let the final call reuse the on-disk bundle.
    for (const nativePlatform of ['android', 'ios', 'android'] as const) {
      const project = await getBundledConfig({
        root,
        config,
        components: [],
        platform: 'native',
        nativePlatform,
      })
      const widths = project?.thestraluiConfig?.tokens.minWidth
      sizes.push([widths?.controlTarget.val, widths?.platformTarget.val])
    }
    expect(sizes).toEqual([
      [48, 48],
      [44, 44],
      [48, 48],
    ])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
