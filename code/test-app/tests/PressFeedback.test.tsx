import { expect, test } from '@playwright/test'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI } from '@thestralui/core'

test('default feedback belongs to the active host and dragging its label leaves no selection', async ({
  page,
}) => {
  const css = createThestralUI(getDefaultThestralUIConfig('web')).getCSS()
  await page.setContent(`<style>${css}</style>
    <div data-pressable role="button" tabindex="0" style="width:300px;padding:12px;border:2px solid #555">
      <span>Choose a place to visit</span>
      <div data-pressable role="button" tabindex="0" style="width:120px;padding:8px">Save it</div>
      <input value="Editable name">
      <span style="user-select:text">Selectable note</span>
    </div>
    <div class="is_View" role="button" aria-disabled="true">
      <span>Tables fully booked</span>
      <input value="Editable reservation">
      <span style="user-select:text">Selectable terms</span>
    </div>`)
  const row = page.getByRole('button').first()
  const label = page.getByText('Choose a place to visit')
  const child = page.getByRole('button', { name: 'Save it', exact: true })
  const drag = async (target: typeof label) => {
    const box = (await target.boundingBox())!
    await page.mouse.move(box.x + 1, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width + 5, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
  }
  await expect(row).toHaveCSS('opacity', '1')
  await child.hover()
  await expect(child).toHaveCSS('opacity', '0.88')
  await page.mouse.down()
  await page.waitForTimeout(600)
  await expect(child).toHaveCSS('opacity', '0.72')
  await expect(row).toHaveCSS('opacity', '1')
  await page.mouse.move(500, 200)
  await page.mouse.up()
  await drag(label)
  expect(await page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(true)
  const disabled = page.getByRole('button', { disabled: true })
  await drag(disabled.getByText('Tables fully booked'))
  expect(await page.evaluate(() => window.getSelection()?.isCollapsed)).toBe(true)
  await expect(disabled).toHaveCSS('opacity', '1')
  for (const host of [row, disabled]) {
    await drag(host.getByText(/Selectable/))
    expect(await page.evaluate(() => window.getSelection()?.toString())).toContain(
      'electable'
    )
    const field = host.getByRole('textbox')
    await expect(field).toHaveCSS('user-select', 'text')
    await drag(field)
    expect(
      await field.evaluate(
        (node: HTMLInputElement) => node.selectionEnd! - node.selectionStart!
      )
    ).toBeGreaterThan(0)
  }
})
