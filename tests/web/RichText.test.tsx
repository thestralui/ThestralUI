import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await setupPage(page, { type: 'useCase', name: 'RichTextCase' })
})

test('wraps every format into the toolbar without horizontal scrolling', async ({
  page,
}) => {
  const toolbars = page.getByRole('group', { name: 'Formatting' })
  await expect(toolbars).toHaveCount(2)
  for (const toolbar of await toolbars.all()) {
    const buttons = toolbar.getByRole('button')
    await expect(buttons).toHaveCount(17)
    await expect(buttons.locator('svg')).toHaveCount(17)
    for (const name of ['Heading 1', 'Heading 6', 'Bulleted list', 'Numbered list']) {
      await expect(toolbar.getByRole('button', { name })).toBeVisible()
    }
    expect(
      await toolbar.evaluate((bar) => {
        const bounds = bar.getBoundingClientRect()
        const rects = Array.from(bar.querySelectorAll('button'), (button) =>
          button.getBoundingClientRect()
        )
        return (
          rects.every((rect) => rect.left >= bounds.left && rect.right <= bounds.right) &&
          rects[0]!.top < rects[rects.length - 1]!.top
        )
      })
    ).toBe(true)
  }
})

test('formats a selection and follows keyboard undo and redo on a narrow screen', async ({
  page,
}) => {
  const input = page.getByTestId('rich-drawn')
  const bold = page.getByTestId('rich-drawn-bold')
  await expect(input).toHaveAccessibleName('Meeting notes')
  await expect(input).toHaveAccessibleDescription(
    'Select text or choose a format before typing.'
  )
  await input.focus()
  await page.keyboard.insertText('Agenda')
  await input.press('ControlOrMeta+a')
  await input.press('ControlOrMeta+b')
  await expect(bold).toHaveAttribute('aria-pressed', 'true')
  const preview = page.getByTestId('rich-preview')
  await expect(preview.locator('b')).toHaveText('Agenda')
  await input.press('ControlOrMeta+z')
  await expect(preview.locator('b')).toHaveCount(0)
  await expect(preview).toHaveText('Agenda')
  await input.press('ControlOrMeta+Shift+z')
  await expect(preview.locator('b')).toHaveText('Agenda')
  await input.press('ControlOrMeta+a')
  await page.getByTestId('rich-drawn-italic').click()
  await expect(preview.locator('i')).toHaveText('Agenda')
  await page.getByTestId('rich-drawn-h6').focus()
  await expect(page.getByTestId('rich-drawn-h6')).toBeInViewport()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(320)
})

test('cleans supplied and pasted HTML before editing, submitting and previewing', async ({
  page,
}) => {
  const original = page.getByTestId('rich-import')
  const system = page.getByTestId('rich-system')
  for (const note of [original, system]) {
    await expect(note).toHaveText('Safe link')
    await expect(note.locator('script, style, img, a, [onclick], [onerror]')).toHaveCount(
      0
    )
  }
  await page.getByTestId('rich-save').click()
  await expect(page.getByTestId('rich-saved')).toHaveText('<p><b>Safe</b> link</p>')
  const input = page.getByTestId('rich-drawn')
  await input.focus()
  await input.evaluate((target) => {
    const data = new DataTransfer()
    data.setData('text/plain', 'Keep this link')
    data.setData(
      'text/html',
      '<html><p onmouseover="void 0"><em style="color:red">Keep</em> ' +
        '<a href="javascript:void(0)">this</a> ' +
        '<a href="mailto:team@example.com" onclick="void 0">link</a>' +
        '<script>hidden script</script><img src="data:image/png;base64,AA==" onerror="void 0"></p></html>'
    )
    const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(paste, 'clipboardData', { value: data })
    target.dispatchEvent(paste)
  })
  await expect(page.getByTestId('rich-html')).toHaveText(
    '<p><i>Keep</i> this <a href="mailto:team@example.com">link</a></p>'
  )
  for (const note of [input, page.getByTestId('rich-preview')]) {
    await expect(note).toHaveText('Keep this link')
    await expect(note.locator('a')).toHaveCount(1)
    await expect(note.locator('a')).toHaveAttribute('href', 'mailto:team@example.com')
    await expect(
      note.locator('script, img, [onclick], [onmouseover], [onerror]')
    ).toHaveCount(0)
  }
})
