import { expect, test, type Locator, type Page } from '@playwright/test'
import { setupPage } from '../web/test-utils'
import { tabStopKey } from './keys'

const contracts = (page: Page) =>
  setupPage(page, { type: 'useCase', name: 'KeyboardContractsCase' })

async function arrowFocus(from: Locator, key: string, destination: Locator) {
  await from.press(tabStopKey(from.page(), key))
  await expect(destination).toBeFocused()
}

test('T-15 tabs skip disabled destinations, wrap, and respect the activation mode', async ({
  page,
}) => {
  await contracts(page)
  for (const manual of [false, true]) {
    const list = page.getByRole('tablist', { name: manual ? '手動' : '自動' })
    await expect(list).toHaveAttribute(
      'aria-orientation',
      manual ? 'vertical' : 'horizontal'
    )
    const first = list.getByRole('tab', { name: '東京' })
    const last = list.getByRole('tab', { name: '京都' })
    const nextKey = manual ? 'ArrowDown' : 'ArrowRight'
    await arrowFocus(first, nextKey, last)
    if (manual) {
      await expect(first).toHaveAttribute('aria-selected', 'true')
      await last.press('Enter')
    }
    await expect(last).toHaveAttribute('aria-selected', 'true')
    await arrowFocus(last, nextKey, first)
    if (manual) await first.press('Space')
    await expect(first).toHaveAttribute('aria-selected', 'true')
    await arrowFocus(first, 'End', last)
    await arrowFocus(last, 'Home', first)
  }
})

test('T-15 radio, slider, accordion, toggle group, checkbox and switch keyboard contracts', async ({
  page,
}) => {
  await contracts(page)
  const radio = page.getByRole('radiogroup', { name: '色' })
  const firstRadio = radio.getByRole('radio', { name: '東京' })
  const lastRadio = radio.getByRole('radio', { name: '京都' })
  await arrowFocus(firstRadio, 'ArrowDown', lastRadio)
  await expect(lastRadio).toBeChecked()
  await arrowFocus(lastRadio, 'ArrowDown', firstRadio)
  await expect(firstRadio).toBeChecked()

  const slider = page.getByRole('slider', { name: '音量' })
  for (const [key, value] of [
    ['ArrowRight', '6'],
    ['ArrowLeft', '5'],
    ['End', '10'],
    ['Home', '0'],
  ]) {
    await slider.press(key)
    await expect(slider).toHaveAttribute('aria-valuenow', value)
  }

  const first = page.getByRole('button', { name: '情報東京' })
  const last = page.getByRole('button', { name: '情報京都' })
  await arrowFocus(first, 'ArrowDown', last)
  await last.press('Space')
  await expect(last).toHaveAttribute('aria-expanded', 'true')
  await arrowFocus(last, 'Home', first)
  await arrowFocus(first, 'End', last)
  await last.press('Enter')
  await expect(last).toHaveAttribute('aria-expanded', 'false')

  const group = page.getByRole('group', { name: '配置' })
  const tokyo = group.getByRole('button', { name: '東京' })
  const kyoto = group.getByRole('button', { name: '京都' })
  await arrowFocus(tokyo, 'ArrowRight', kyoto)
  await kyoto.press('Space')
  await expect(kyoto).toHaveAttribute('aria-pressed', 'true')
  await arrowFocus(kyoto, 'ArrowRight', tokyo)
  for (const widget of [
    page.getByRole('checkbox', { name: '確認' }),
    page.getByRole('switch', { name: '通知' }),
  ]) {
    await widget.press('Space')
    await expect(widget).toBeChecked()
    await widget.press('Space')
    await expect(widget).not.toBeChecked()
  }
})

test('T-15 menu and select expose and operate their items from the keyboard', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'MenuAccessibilityCase' })
  const menu = page.getByTestId('menu-trigger')
  await menu.press('Enter')
  const settings = page.getByRole('menuitem', { name: 'Settings' })
  await expect(settings).toBeFocused()
  await arrowFocus(settings, 'ArrowDown', page.getByRole('menuitem', { name: 'Profile' }))
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()

  await setupPage(page, { type: 'useCase', name: 'SelectFocusScopeCase' })
  const select = page.getByTestId('basic-select-trigger')
  await select.press('Space')
  const apple = page.getByRole('option', { name: 'Apple' })
  await expect(apple).toBeFocused()
  const banana = page.getByRole('option', { name: 'Banana' })
  await arrowFocus(apple, 'ArrowDown', banana)
  await banana.press('Enter')
  await expect(select).toContainText('Banana')
  await expect(select).toBeFocused()
})

const checkReturn = (opener: Locator) => expect(opener).toBeFocused()
async function openWithoutFocus(opener: Locator) {
  await opener.evaluate((node) =>
    node.addEventListener('mousedown', (event) => event.preventDefault(), { once: true })
  )
  await opener.click()
}

test('T-16 pointer openers regain focus when Dialog, Popover, Menu and Select close', async ({
  page,
}) => {
  for (const [name, openerId, insideId] of [
    ['PopupConformanceCase', 'dialog-trigger', 'dialog-input'],
    ['PopupConformanceCase', 'popover-trigger', 'popover-input'],
    ['MenuAccessibilityCase', 'menu-trigger', 'menu-item-1'],
    ['SelectFocusScopeCase', 'basic-select-trigger', 'select-apple'],
  ]) {
    await setupPage(page, { type: 'useCase', name })
    const opener = page.getByTestId(openerId)
    await openWithoutFocus(opener)
    const inside = page.getByTestId(insideId)
    await expect(inside).toBeVisible()
    await inside.focus()
    await page.keyboard.press('Escape')
    await expect(inside).toBeHidden()
    await checkReturn(opener)
  }
})

test('T-15/T-16 modal Tab wraps and a single action dismissing nested dialogs restores the outer opener', async ({
  page,
}) => {
  await contracts(page)
  const opener = page.getByRole('button', { name: '開く', exact: true })
  await opener.press('Enter')
  const parent = page.getByRole('dialog', { name: '親' })
  const first = parent.getByRole('button', { name: '起動元を削除' })
  const last = parent.getByRole('button', { name: '閉じる', exact: true })
  await arrowFocus(last, 'Tab', first)
  await arrowFocus(first, 'Shift+Tab', last)
  await parent.getByRole('button', { name: '子を開く' }).press('Enter')
  const child = page.getByRole('dialog', { name: '子' })
  await child.getByRole('button', { name: '両方閉じる' }).press('Enter')
  await expect(child).toBeHidden()
  await expect(parent).toBeHidden()
  await checkReturn(opener)
})

test('T-16 a removed pointer opener falls back to the prior focus', async ({ page }) => {
  await contracts(page)
  const previous = page.getByRole('button', { name: '戻る' })
  const opener = page.getByRole('button', { name: '開く', exact: true })
  await previous.focus()
  await openWithoutFocus(opener)
  await page.getByRole('button', { name: '起動元を削除' }).press('Enter')
  await expect(opener).toHaveCount(0)
  await checkReturn(previous)
})

test('T-16 one action dismissing sibling dialogs restores the latest opener', async ({
  page,
}) => {
  await contracts(page)
  for (const [older, newer] of [
    ['左', '右'],
    ['右', '左'],
  ]) {
    await page.getByRole('button', { name: older + 'を開く' }).press('Enter')
    const first = page.getByRole('dialog', { name: older, exact: true })
    await expect(first.getByRole('button', { name: 'すべて閉じる' })).toBeFocused()
    const opener = page.getByRole('button', { name: newer + 'を開く' })
    await opener.press('Enter')
    const second = page.getByRole('dialog', { name: newer, exact: true })
    const close = second.getByRole('button', { name: 'すべて閉じる' })
    await expect(close).toBeFocused()
    await close.press('Enter')
    await expect(first).toBeHidden()
    await expect(second).toBeHidden()
    await checkReturn(opener)
  }
})

test('T-16 keyboard Sheet and Tooltip dismissal restores or retains the opener', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'SheetWebKeyboardCase' })
  const opener = page.getByTestId('sheet-web-kb-open')
  await opener.press('Enter')
  const close = page.getByTestId('sheet-web-kb-cancel')
  await expect(close).toBeVisible()
  await close.press('Enter')
  await checkReturn(opener)

  await setupPage(page, { type: 'useCase', name: 'TooltipCase' })
  const trigger = page.getByTestId('focus-tooltip-trigger').getByRole('button')
  await trigger.focus()
  const tip = page.getByTestId('focus-tooltip-content')
  await expect(tip).toBeVisible()
  await trigger.press('Escape')
  await expect(tip).toBeHidden()
  await checkReturn(trigger)
})

const named = (page: Page, role: Parameters<Page['getByRole']>[0], name: string) =>
  page.getByRole(role, { name, exact: true })
const families = [
  ['button', '編集'],
  ['link', 'العقد'],
  ['checkbox', '確認'],
  ['switch', '通知'],
  ['radiogroup', '色'],
  ['radio', '東京'],
  ['slider', '音量'],
  ['combobox', '都市'],
  ['textbox', '名前'],
  ['textbox', '住所'],
  ['tablist', '手動'],
  ['group', '配置'],
  ['button', '情報東京'],
  ['progressbar', '転送'],
  ['progressbar', '読込'],
  ['img', '山田'],
  ['button', '詳細'],
] as const
async function checkName(
  page: Page,
  role: Parameters<Page['getByRole']>[0],
  name: string
) {
  await expect(named(page, role, name)).toBeVisible()
}

test('T-18 localized accessible names and state survive component composition', async ({
  page,
}) => {
  await contracts(page)
  for (const [role, name] of families) await checkName(page, role, name)
  await expect(named(page, 'checkbox', '確認')).not.toBeChecked()
  await expect(named(page, 'switch', '通知')).not.toBeChecked()
  await expect(named(page, 'radio', '東京')).toBeChecked()
  await expect(named(page, 'combobox', '都市')).toHaveAttribute('aria-expanded', 'false')
  await expect(named(page, 'slider', '音量')).toHaveAttribute('aria-valuenow', '5')
  await expect(named(page, 'button', '情報東京')).toHaveAttribute(
    'aria-expanded',
    'false'
  )
  await expect(
    named(page, 'group', '配置').getByRole('button', { name: '東京' })
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    named(page, 'tablist', '手動').getByRole('tab', { name: '東京' })
  ).toHaveAttribute('aria-selected', 'true')
  await expect(named(page, 'progressbar', '転送')).toHaveAttribute('aria-valuenow', '40')
  const details = named(page, 'button', '詳細')
  await expect(details).toHaveAttribute('aria-expanded', 'false')
  await details.press('Space')
  await expect(details).toHaveAttribute('aria-expanded', 'true')
})

async function checkError(widget: Locator, message: string) {
  await expect(widget).toHaveAttribute('aria-invalid', 'true')
  await expect(widget).toHaveAccessibleDescription(message)
}
test('T-23 Field links errors and required state; readonly participates in focus and submission', async ({
  page,
}) => {
  await contracts(page)
  for (const [role, label] of [
    ['textbox', '名前'],
    ['textbox', '住所'],
    ['checkbox', '確認'],
    ['switch', '通知'],
    ['radiogroup', '色'],
    ['combobox', '都市'],
    ['slider', '音量'],
  ] as const) {
    const widget = named(page, role, label)
    await checkError(widget, label + 'を確認')
    // toHaveJSProperty crashes Firefox 159 pages under Playwright 1.65.2 (known-failures KF-2).
    if (role === 'textbox')
      await expect
        .poll(() => widget.evaluate((e) => (e as HTMLInputElement).required))
        .toBe(true)
    else await expect(widget).toHaveAttribute('aria-required', 'true')
  }
  const readonly = named(page, 'textbox', '読取専用')
  const disabled = named(page, 'textbox', '無効')
  await readonly.focus()
  await expect(readonly).toBeFocused()
  await page.keyboard.type('変更')
  await expect(readonly).toHaveValue('保存')
  await expect(disabled).toBeDisabled()
  await arrowFocus(readonly, 'Tab', named(page, 'textbox', '名前'))
  await named(page, 'button', '送信').click()
  const result = JSON.parse((await page.locator('output').textContent())!)
  expect(result.readonly).toBe('保存')
  expect(result).not.toHaveProperty('disabled')
})

test('T-23 readonly controls remain usable in the tab order and disabled controls are skipped', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'FieldModesCase' })
  for (const [role, label] of [
    ['textbox', '名前'],
    ['textbox', '住所'],
    ['checkbox', '確認'],
    ['switch', '通知'],
    ['radiogroup', '色'],
    ['combobox', '都市'],
    ['slider', '音量'],
  ] as const) {
    const readonly = named(page, role, label + ' readonly')
    const stop =
      role === 'radiogroup' ? readonly.getByRole('radio', { name: '東京' }) : readonly
    await arrowFocus(named(page, 'button', label + 'の前'), 'Tab', stop)
    await expect(readonly).toHaveAttribute('aria-readonly', 'true')
    switch (role) {
      case 'textbox':
        await page.keyboard.type('x')
        await expect(stop).toHaveValue('保存')
        break
      case 'checkbox':
      case 'switch':
        await stop.press('Space')
        await expect(stop).not.toBeChecked()
        break
      case 'radiogroup':
        await stop.press('ArrowDown')
        await expect(stop).toBeChecked()
        break
      case 'slider':
        await stop.press('Home')
        await expect(stop).toHaveAttribute('aria-valuenow', '5')
        break
      case 'combobox':
        await stop.press('Space')
        await expect(stop).toHaveAttribute('aria-expanded', 'false')
        break
    }
    const disabled = named(page, role, label + ' disabled')
    await expect(
      role === 'radiogroup' ? disabled.getByRole('radio', { name: '東京' }) : disabled
    ).toBeDisabled()
    await page.keyboard.press(tabStopKey(page, 'Tab'))
    await expect(named(page, 'button', label + 'の後')).toBeFocused()
  }
})

test('T-18 alert dialogs, context-menu items and adapted sheets publish their names', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'AlertDialogFixture' })
  await page.getByRole('button', { name: 'Show Alert' }).press('Enter')
  const alert = page.getByRole('alertdialog', { name: 'Accept' })
  await expect(alert).toHaveAttribute('aria-modal', 'true')
  await expect(alert.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await setupPage(page, { type: 'useCase', name: 'ContextMenuControlledCase' })
  await page.getByTestId('controlled-trigger').click({ button: 'right' })
  await expect(
    page.getByRole('menu').getByRole('menuitem', { name: 'One' })
  ).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { type: 'useCase', name: 'SheetDialogNamingCase' })
  await page.getByRole('button', { name: 'Open settings' }).click()
  await expect(
    page
      .getByRole('dialog', { name: 'Trip settings sheet' })
      .getByRole('button', { name: 'Close settings' })
  ).toBeVisible()
})

test('T-15 self-test rejects a frozen roving focus group', async ({ page }) => {
  await page.setContent('<button>First</button><button>Last</button>')
  await expect(
    arrowFocus(page.getByText('First'), 'ArrowRight', page.getByText('Last'))
  ).rejects.toThrow(/toBeFocused/)
})
test('T-16 self-test rejects focus returned to a different opener', async ({ page }) => {
  await page.setContent('<button>Opener</button><button>Elsewhere</button>')
  await page.getByText('Elsewhere').focus()
  await expect(checkReturn(page.getByText('Opener'))).rejects.toThrow(/toBeFocused/)
})
test('T-18 self-test rejects a nameless icon action', async ({ page }) => {
  await page.setContent('<button><svg aria-hidden="true"></svg></button>')
  await expect(checkName(page, 'button', '編集')).rejects.toThrow(/toBeVisible/)
})
test('T-23 self-test rejects an error with a dangling description reference', async ({
  page,
}) => {
  await page.setContent(
    '<input aria-invalid="true" aria-describedby="missing"><span>Error</span>'
  )
  await expect(checkError(page.getByRole('textbox'), 'Error')).rejects.toThrow(
    /toHaveAccessibleDescription/
  )
})
