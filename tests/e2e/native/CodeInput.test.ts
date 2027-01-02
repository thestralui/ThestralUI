import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { by, device, element, expect, waitFor } from 'detox'
import { PNG } from 'pngjs'
import { safeLaunchApp, withSync } from './utils/detox'
import { backspace, checkKeyboard, paste, pressDigit } from './utils/editor'
import { useSoftwareKeyboard } from './utils/keyboard'

async function checkBlankColumn(name: string, column: number, y: number, height: number) {
  const shot = PNG.sync.read(readFileSync(await device.takeScreenshot(name)))
  const at = (row: number) => shot.data[4 * (row * shot.width + column)]
  const backdrop = at(y + Math.round(height / 5))
  for (let row = Math.ceil(height / 3); row < (2 * height) / 3; row++) {
    assert(Math.abs(at(y + row) - backdrop) < 10, name + ': underlying text visible')
  }
}

describe('CodeInput', () => {
  useSoftwareKeyboard()

  it('keeps one editor focused through completion and correction in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CodeInputCase' },
    })
    const input = element(by.id('code-drawn'))
    const count = element(by.id('code-completions'))
    const recovery = element(by.id('code-system'))
    await waitFor(input).toExist().withTimeout(180000)
    await expect(element(by.id('code-drawn-cells'))).toBeVisible()
    await expect(input).toHaveLabel('Verification code')
    await expect(recovery).toHaveLabel('Recovery code')
    await withSync(() => input.tap())
    await checkKeyboard('number')
    await withSync(() => input.typeText('01234'))
    await waitFor(input).toHaveText('01234').withTimeout(5000)
    await pressDigit('code-drawn', 5)
    await waitFor(count).toHaveText('Completed entries: 1').withTimeout(5000)
    await expect(input).toHaveText('012345')
    await expect(input).toBeFocused()
    await backspace('code-drawn')
    await waitFor(input).toHaveText('01234').withTimeout(5000)
    await withSync(() => recovery.tap())
    await waitFor(element(by.text('Enter all six digits.')))
      .toBeVisible()
      .withTimeout(5000)
    await expect(input).toHaveText('01234')
    await withSync(() => input.tap())
    await paste('code-drawn', '012345')
    await waitFor(count).toHaveText('Completed entries: 2').withTimeout(5000)
    await expect(input).toBeFocused()
    await withSync(() => recovery.tap())
    await waitFor(element(by.text('Enter all six digits.')))
      .not.toExist()
      .withTimeout(5000)
    await expect(input).toHaveText('012345')
    await checkKeyboard('text')
    await paste('code-system', 'ac-٠١ 2b')
    await waitFor(recovery).toHaveText('AC012B').withTimeout(5000)
    await expect(recovery).toBeFocused()
    if (device.getPlatform() === 'android') {
      // Check the gap between the first two cells for ink from the underlying editor.
      const attrs = await recovery.getAttributes()
      assert('frame' in attrs)
      const { x, y, width, height } = attrs.frame
      const gap = height / 6 // 8dp between 48dp-high cells
      const column = Math.round(x + (width - 5 * gap) / 6 + gap / 2)
      await checkBlankColumn('code-spacing', column, y, height)
    }
    await withSync(() => recovery.tapReturnKey())
    await waitFor(recovery).not.toBeFocused().withTimeout(5000)
    await expect(recovery).toHaveText('AC012B')

    await element(by.id('editor-scroll')).scrollTo('bottom')
    const disabled = element(by.id('code-disabled'))
    await expect(disabled).toHaveLabel('Expired code')
    await expect(disabled).toHaveText('08')
    const attributes = await disabled.getAttributes()
    assert('enabled' in attributes && !attributes.enabled, 'Expired code is editable')
    if (device.getPlatform() === 'android') {
      // In the faded first cell the space before the centered zero must stay blank.
      const { x, y, height } = attributes.frame
      await checkBlankColumn('code-disabled', x + Math.round(height / 8), y, height)
    }

    const reserved = element(by.id('code-refused'))
    await withSync(() => reserved.tap())
    await paste('code-refused', '427')
    await waitFor(element(by.id('code-not-saved')))
      .toHaveText('Code unchanged')
      .withTimeout(5000)
    await expect(reserved).toHaveText('42')
    await expect(count).toHaveText('Completed entries: 2')
  })
})
