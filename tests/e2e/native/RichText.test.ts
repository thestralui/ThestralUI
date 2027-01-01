import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { useSoftwareKeyboard } from './utils/keyboard'

describe('Rich text', () => {
  useSoftwareKeyboard()

  it('submits only safe imported HTML and formats typed text in the drawn editor', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'RichTextCase' },
    })
    const scroll = by.id('rich-scroll')
    const editor = element(by.id('rich-drawn'))
    await waitFor(editor).toBeVisible().withTimeout(180000)
    await waitFor(element(by.id('rich-system')))
      .toBeVisible()
      .whileElement(scroll)
      .scroll(140, 'down')
    const save = element(by.id('rich-save'))
    await waitFor(save).toBeVisible().whileElement(scroll).scroll(100, 'down')
    await withSync(() => save.tap())
    await waitFor(element(by.id('rich-saved')))
      .toHaveText('<p><b>Safe</b> link</p>')
      .withTimeout(5000)
    await element(scroll).scrollTo('top')
    await withSync(() => editor.tap())
    await withSync(() => element(by.id('rich-drawn-bold')).tap())
    const input =
      device.getPlatform() === 'ios'
        ? element(by.type('UITextView').withAncestor(by.id('rich-drawn')))
        : editor
    await withSync(() => input.typeText('Agenda'))
    await waitFor(element(by.id('rich-html')))
      .toHaveText('<p><b>Agenda</b></p>')
      .withTimeout(5000)
    await expect(element(by.id('rich-preview'))).toExist()
  })
})
