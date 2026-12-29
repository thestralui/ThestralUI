const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins')

// Fabric measures glyph advances. API 35+ TextViews can instead break lines
// using ink bounds, even when their measured advances fit in the assigned width.
module.exports = function withAndroidTypography(config, { themeName = 'AppTheme' } = {}) {
  return withAndroidStyles(config, (mod) => {
    const xml = mod.modResults
    if (!xml.resources.style?.some((style) => style.$.name === themeName)) {
      throw new Error(
        `Android typography could not find the configured style "${themeName}"`
      )
    }
    xml.resources.$ ??= {}
    xml.resources.$['xmlns:tools'] ??= 'http://schemas.android.com/tools'
    mod.modResults = AndroidConfig.Styles.assignStylesValue(xml, {
      parent: { name: themeName },
      name: 'android:useBoundsForWidth',
      value: 'false',
      targetApi: '35',
      add: true,
    })
    return mod
  })
}
