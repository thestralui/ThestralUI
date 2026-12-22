const { describe, expect, test } = require('bun:test')
const withDetoxSkipSplash = require('./detox-skip-splash')
const { patchMainActivity } = withDetoxSkipSplash

const mainActivity = `package com.thestralui.thestraluitestapp

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    SplashScreenManager.registerOnActivity(this)
    super.onCreate(null)
  }
}
`

describe('detox skip splash config plugin', () => {
  test('only a native visual launch selects Material 3 and keeps the keyboard over the page', async () => {
    const android = withDetoxSkipSplash({}).mods.android
    const activity = await android.mainActivity({
      modResults: { contents: mainActivity },
    })
    const contents = activity.modResults.contents
    expect(contents)
      .toContain(`if (intent?.getBooleanExtra("thestraluiNativeVisual", false) == true) {
      setTheme(R.style.ThestralNativeVisualTheme)
      window.setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING)
      // Match the standalone fixture manifest when resolving absolute and relative padding.
      applicationInfo.flags = applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_SUPPORTS_RTL.inv()
    } else if (isUnderDetox())`)
    expect(contents.indexOf('setSoftInputMode')).toBeLessThan(
      contents.indexOf('super.onCreate')
    )
    expect(contents.match(/setSoftInputMode/g)).toHaveLength(1)
  })

  test('adds an unmodified Material 3 style once and preserves the app theme', async () => {
    const android = withDetoxSkipSplash({}).mods.android
    const appTheme = {
      $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
      item: [{ $: { name: 'colorPrimary' }, _: '@color/colorPrimary' }],
    }
    const resources = { style: [structuredClone(appTheme)] }
    const first = await android.styles({ modResults: { resources } })
    const second = await android.styles(first)
    expect(second.modResults.resources.style).toEqual([
      appTheme,
      {
        $: {
          name: 'ThestralNativeVisualTheme',
          parent: 'Theme.Material3.DayNight.NoActionBar',
        },
      },
    ])
  })

  test('switches Detox launches to the AppCompat app theme', () => {
    const patched = patchMainActivity(mainActivity)

    expect(patched).toContain(`if (isUnderDetox()) {
      setTheme(R.style.AppTheme)
    } else {
      SplashScreenManager.registerOnActivity(this)
    }`)
    expect(patched).toContain('private fun isUnderDetox(): Boolean')
  })

  test('is idempotent', () => {
    const patched = patchMainActivity(mainActivity)

    expect(patchMainActivity(patched)).toBe(patched)
  })

  test('fails when Expo changes the generated activity template', () => {
    expect(() => patchMainActivity('class MainActivity {}')).toThrow(
      'could not find SplashScreenManager registration'
    )
  })
})
