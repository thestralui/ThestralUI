import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

import { getBundledConfig } from '../../../../devtools/compiler/src/static/node/bundleConfig'

test('the same native config resolves the Glass control target for each device platform', async () => {
  const { root, dispose } = createTestWorkspace('native-config-', {
    nodeModules: join(import.meta.dirname, '../../../../node_modules'),
  })
  try {
    const config = join(root, 'thestralui.config.cjs')
    // A token-only config exercises native resolution without bundling the full theme preset.
    writeFileSync(
      config,
      `const { minimumControlSize } = require('thestralui/glass/native')
const { Platform } = require('react-native')
module.exports = {
  tokens: {
    minWidth: {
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
    dispose()
  }
})

test('native configuration reads typography and device flags from the styling entry', async () => {
  const { root, dispose } = createTestWorkspace('native-styling-config-', {
    nodeModules: join(import.meta.dirname, '../../../../node_modules'),
  })
  try {
    const config = join(root, 'thestralui.config.cjs')
    writeFileSync(
      config,
      `const { getTypography, isIos, isAndroid, isWeb, createThestralUI } = require('thestralui/styling')
const app = require('thestralui')
module.exports = {
  tokens: {
    minWidth: {
      device: isWeb ? 0 : isIos ? 44 : isAndroid ? 48 : 1,
      shared: Number(createThestralUI === app.createThestralUI),
      spacing: getTypography('display').letterSpacing,
    },
  },
}
`
    )
    for (const nativePlatform of ['android', 'ios'] as const) {
      const project = await getBundledConfig({
        root,
        config,
        components: [],
        platform: 'native',
        nativePlatform,
      })
      const widths = project?.thestraluiConfig?.tokens.minWidth
      expect(widths?.device.val).toBe(nativePlatform === 'ios' ? 44 : 48)
      expect(widths?.shared.val).toBe(1)
      expect(widths?.spacing.val).toBe(-0.4)
    }
  } finally {
    dispose()
  }
})
