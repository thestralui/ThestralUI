const assert = require('node:assert/strict')
const { mkdir, mkdtemp, readFile, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { AndroidConfig, BaseMods, evalModsAsync } = require('expo/config-plugins')
const withAndroidTypography = require('@thestralui/expo-modules/android-typography')

async function prebuild(projectRoot, options) {
  const config = withAndroidTypography(
    { name: 'Typography', slug: 'typography' },
    options
  )
  BaseMods.withAndroidBaseMods(config, {
    providers: { styles: BaseMods.getAndroidModFileProviders().styles },
  })
  await evalModsAsync(config, { projectRoot, platforms: ['android'] })
}

for (const name of ['AppTheme', 'Brand.Theme']) {
  test(`two Android prebuilds update only the requested ${name} theme`, async (t) => {
    const project = await mkdtemp(join(tmpdir(), 'android-typography-'))
    t.after(() => rm(project, { recursive: true, force: true }))
    const values = join(project, 'android/app/src/main/res/values')
    await mkdir(values, { recursive: true })
    const styles = join(values, 'styles.xml')
    const namespace =
      name === 'AppTheme' ? '' : ' xmlns:tools="http://schemas.android.com/tools"'
    const existing =
      name === 'AppTheme' ? '' : '<item name="android:useBoundsForWidth">true</item>'
    await writeFile(
      styles,
      `<resources${namespace}><style name="${name}" parent="Theme.Material3.DayNight"><item name="colorPrimary">@color/brand</item>${existing}</style><style name="Theme.App.SplashScreen" parent="${name}"><item name="android:windowBackground">@color/splash</item></style></resources>`
    )
    const options = name === 'AppTheme' ? undefined : { themeName: name }
    await prebuild(project, options)
    const first = await readFile(styles, 'utf8')
    await prebuild(project, options)
    assert.equal(await readFile(styles, 'utf8'), first)
    const xml = await AndroidConfig.Styles.readStylesXMLAsync({ path: styles })
    assert.equal(xml.resources.$['xmlns:tools'], 'http://schemas.android.com/tools')
    assert.deepEqual(
      xml.resources.style.map((style) => style.$),
      [
        { name, parent: 'Theme.Material3.DayNight' },
        { name: 'Theme.App.SplashScreen', parent: name },
      ]
    )
    assert.deepEqual(xml.resources.style[0].item, [
      { _: '@color/brand', $: { name: 'colorPrimary' } },
      { _: 'false', $: { name: 'android:useBoundsForWidth', 'tools:targetApi': '35' } },
    ])
    assert.deepEqual(xml.resources.style[1].item, [
      { _: '@color/splash', $: { name: 'android:windowBackground' } },
    ])
  })
}
