import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

// Verify each import source mounts the example before trying the interaction.
async function checkSources(page: Page, count: number) {
  for (let i = count - 1; i >= 0; i--) {
    const source = page.getByTestId(`demo-source-${i}`)
    await source.click()
    await expect(source).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('demo-example')).toBeVisible()
  }
}

test.afterEach(async ({ page }) => {
  const errors = (await page.consoleMessages()).filter(
    (message) => message.type() === 'error'
  )
  expect(errors.map((message) => message.text())).toEqual([])
  expect(await page.pageErrors()).toEqual([])
})

test('Accordion opens directions for a museum visit', async ({ page }) => {
  await setupPage(page, { name: 'AccordionDemoFixture', type: 'useCase' })
  await checkSources(page, 2)
  await page.getByText('Getting here', { exact: true }).click()
  await expect(
    page.getByText('Take the green line to Park Street.', { exact: true })
  ).toBeVisible()
})

test('Adapt moves actions into a compact toolbar', async ({ page }) => {
  await setupPage(page, { name: 'AdaptDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Use compact toolbar', { exact: true }).click()
  await expect(page.getByText('Toolbar actions', { exact: true })).toBeVisible()
})

test('AlertDialog saves a draft before closing', async ({ page }) => {
  await setupPage(page, { name: 'AlertDialogDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Close draft', { exact: true }).click()
  await expect(page.getByText('Save changes?', { exact: true })).toBeVisible()
  await page.getByText('Save draft', { exact: true }).click()
  await expect(page.getByText('Draft saved', { exact: true })).toBeVisible()
})

test('Anchor opens the project in a separate tab', async ({ page }) => {
  await setupPage(page, { name: 'AnchorDemoFixture', type: 'useCase' })
  const link = page.getByRole('link', { name: 'Browse ThestralUI on GitHub' })
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(link).toHaveAttribute('href', 'https://github.com/roopism/thestralUI')
})

test('Animate removes the platform when the details close', async ({ page }) => {
  await setupPage(page, { name: 'AnimateDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await expect(page.getByText('Board at platform 6', { exact: true })).toBeVisible()
  await page.getByText('Hide platform', { exact: true }).click()
  await expect(page.getByText('Board at platform 6')).toHaveCount(0)
})

test('AnimatePresence replaces the empty state with a saved article', async ({
  page,
}) => {
  await setupPage(page, { name: 'AnimatePresenceDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Save article', { exact: true }).click()
  await expect(page.getByText('Walking the coast', { exact: true })).toBeVisible()
})

test('Avatar falls back to initials without a logo', async ({ page }) => {
  await setupPage(page, { name: 'AvatarDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Show initials', { exact: true }).click()
  await expect(page.getByText('OS', { exact: true })).toBeVisible()
})

test('Button saves an article for later', async ({ page }) => {
  await setupPage(page, { name: 'ButtonDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Save for later', { exact: true }).click()
  await expect(page.getByText('Saved for later', { exact: true })).toBeVisible()
})

test('Card confirms a seat reservation', async ({ page }) => {
  await setupPage(page, { name: 'CardDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Reserve a seat', { exact: true }).click()
  await expect(page.getByText('Your seat is reserved.', { exact: true })).toBeVisible()
})

test('Checkbox turns off optional reminders', async ({ page }) => {
  await setupPage(page, { name: 'CheckboxDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByRole('checkbox', { name: 'Event reminders' }).click()
  await expect(page.getByText('Reminders paused')).toBeVisible()
})

test('Collapsible hides delivery instructions', async ({ page }) => {
  await setupPage(page, { name: 'CollapsibleDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Hide delivery instructions', { exact: true }).click()
  await expect(
    page.getByText('Show delivery instructions', { exact: true })
  ).toBeVisible()
})

test('ContextMenu opens record actions with a secondary click', async ({ page }) => {
  await setupPage(page, { name: 'ContextMenuDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('June field notes').click({ button: 'right' })
  await expect(page.getByText('Inspect record')).toBeVisible()
})

test('Dialog opens a collection editor', async ({ page }) => {
  await setupPage(page, { name: 'DialogDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Edit title', { exact: true }).click()
  await expect(page.getByText('Rename collection', { exact: true })).toBeVisible()
})

test('Dismissable keeps a related branch open until Escape', async ({ page }) => {
  await setupPage(page, { name: 'DismissableDemoFixture', type: 'useCase' })
  await page.getByText('Route details', { exact: true }).click()
  await expect(
    page.getByText('Trains stop at East Park instead of Hill Road.', { exact: true })
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Read notice', { exact: true })).toBeVisible()
})

test('EnsureFlexed measures a narrower delivery column', async ({ page }) => {
  await setupPage(page, { name: 'EnsureFlexedDemoFixture', type: 'useCase' })
  const measure = page.getByTestId('column-measure')
  const width = () => measure.evaluate((node) => node.getBoundingClientRect().width)
  const wide = await width()
  await page.getByText('Change column width').click()
  await expect.poll(width).toBeLessThan(wide)
  expect(await width()).toBeGreaterThan(0)
})

test('Field reports a short profile name', async ({ page }) => {
  await setupPage(page, { name: 'FieldDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByLabel('Profile name').fill('x')
  await expect(page.getByRole('alert')).toHaveText('That name is too short.')
})

test('Fieldset disables the address for order pickup', async ({ page }) => {
  await setupPage(page, { name: 'FieldsetDemoFixture', type: 'useCase' })
  const street = page.getByLabel('Street', { exact: true })
  const postcode = page.getByLabel('Postal code', { exact: true })
  await expect(street).toBeEnabled()
  await page.getByText('Collect in store', { exact: true }).click()
  await expect(street).toBeDisabled()
  await expect(postcode).toBeDisabled()
  await expect(
    page.getByText('No address needed for pickup.', { exact: true })
  ).toBeVisible()
})

test('FocusGuard shares one pair of guards while confirming edits', async ({ page }) => {
  await setupPage(page, { name: 'FocusGuardDemoFixture', type: 'useCase' })
  const guards = page.locator('[data-thestralui-focus-guard]')
  await page.getByText('Close editor').click()
  await expect(guards).toHaveCount(2)
  await page.getByText('Save edits').click()
  await expect(page.getByText('Edits saved')).toBeVisible()
  await expect(guards).toHaveCount(2)
})

test('FocusScope loops focus within the project editor', async ({ page }) => {
  await setupPage(page, { name: 'FocusScopeDemoFixture', type: 'useCase' })
  for (const [source, name] of [
    ['Controller', 'Wildflowers'],
    ['Provider', 'Orchard'],
  ]) {
    await page.getByText(source, { exact: true }).click()
    await page.getByText('Rename project').click()
    const input = page.getByLabel('Project name')
    await input.fill(name)
    await page.getByRole('button', { name: 'Done editing' }).focus()
    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()
    await page.getByText('Done editing').click()
    await expect(page.getByText(name, { exact: true })).toBeVisible()
  }
})

test('Form previews a contact before submission', async ({ page }) => {
  await setupPage(page, { name: 'FormDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByPlaceholder('Contact name').fill('Sol')
  await page.getByText('Preview name').click()
  await expect(page.getByText('Preview · Sol')).toBeVisible()
  await page.getByText('Save contact', { exact: true }).click()
  await expect(page.getByText('Saved Sol')).toBeVisible()
})

test('Group adds a seat to the reservation', async ({ page }) => {
  await setupPage(page, { name: 'GroupDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByLabel('Add a seat').click()
  await expect(page.getByText('2 seats')).toBeVisible()
})

test('Input tracks the subject and remaining message length', async ({ page }) => {
  await setupPage(page, { name: 'InputDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByLabel('Subject').fill('Spring')
  await page.getByLabel('Message').fill('Hello')
  await expect(page.getByText('Spring · 155 characters left')).toBeVisible()
})

test('Label focuses the recipient field when pressed', async ({ page }) => {
  await setupPage(page, { name: 'LabelDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Recipient name').click()
  await expect(page.locator('#recipient')).toBeFocused()
})

test('LinearGradient reverses the elevation scale', async ({ page }) => {
  await setupPage(page, { name: 'LinearGradientDemoFixture', type: 'useCase' })
  const key = page.getByTestId('elevation').locator('span').first()
  const paint = () => key.evaluate((node) => getComputedStyle(node).backgroundImage)
  const before = await paint()
  expect(before).toContain('linear-gradient')
  await page.getByText('Reverse scale').click()
  await expect.poll(paint).not.toBe(before)
  await expect(page.getByText('High to low')).toBeVisible()
})

test('ListItem pairs each departure with its platform and time', async ({ page }) => {
  await setupPage(page, { name: 'ListItemDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  const departures = page.getByRole('list')
  await expect(departures).toContainText(/Brighton\s*Platform 2\s*09:15/)
  await expect(departures).toContainText(/Cambridge\s*Platform 4\s*09:40/)
})

test('Menu opens the record commands', async ({ page }) => {
  await setupPage(page, { name: 'MenuDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Record actions', { exact: true }).click()
  await expect(page.getByText('Inspect record', { exact: true })).toBeVisible()
})

test('Popover shows priority choices', async ({ page }) => {
  await setupPage(page, { name: 'PopoverDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Set priority', { exact: true }).click()
  await expect(page.getByText('High priority', { exact: true })).toBeVisible()
})

test('Popper positions a hint below the account name', async ({ page }) => {
  await setupPage(page, { name: 'PopperDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Show hint', { exact: true }).click()
  await expect(page.getByText('Choose a unique name.', { exact: true })).toBeVisible()
})

test('Portal pins the notice to the screen', async ({ page }) => {
  await setupPage(page, { name: 'PortalDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Pin notice', { exact: true }).click()
  await expect(
    page.getByText('The reading room closes at six.', { exact: true })
  ).toBeVisible()
})

test('Progress advances the course by one lesson', async ({ page }) => {
  await setupPage(page, { name: 'ProgressDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  const progress = page.getByRole('progressbar', { name: 'Completed lessons' })
  await expect(progress).toHaveAttribute('aria-valuenow', '1')
  await page.getByText('Finish lesson', { exact: true }).click()
  await expect(progress).toHaveAttribute('aria-valuenow', '2')
  await expect(page.getByText('2 of 4 lessons completed', { exact: true })).toBeVisible()
})

test('Provider inherits transitions from the surrounding preview', async ({ page }) => {
  await setupPage(page, { name: 'ProviderDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Inherit transitions', { exact: true }).click()
  await expect(page.getByText('Parent transitions', { exact: true })).toBeVisible()
})

test('RadioGroup shows the benefit of a business fare', async ({ page }) => {
  await setupPage(page, { name: 'RadioGroupDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByRole('radio', { name: 'Business' }).click()
  await expect(page.getByText('Lounge access included')).toBeVisible()
})

test('ReactNativeWeb selects a different palette', async ({ page }) => {
  await setupPage(page, { name: 'ReactNativeWebDemoFixture', type: 'useCase' })
  await expect(page.locator('img[alt="Colour bands"]')).toHaveCount(1)
  await page.getByText('Dusk', { exact: true }).click()
  await expect(page.getByText('Selected palette · Dusk', { exact: true })).toBeVisible()
})

test('RemoveScroll shows a scrollable list of route stops', async ({ page }) => {
  await setupPage(page, { name: 'RemoveScrollDemoFixture', type: 'useCase' })
  await page.getByText('Show stops', { exact: true }).click()
  await expect(page.getByText('Market Square', { exact: true })).toBeVisible()
  await page.getByText('Close stops', { exact: true }).click()
  await expect(page.getByText('Market Square')).toHaveCount(0)
})

test('RovingFocus moves through calendar views with arrow keys', async ({ page }) => {
  await setupPage(page, { name: 'RovingFocusDemoFixture', type: 'useCase' })
  await page.getByRole('button', { name: 'Day', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: 'Week' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Week view')).toBeVisible()
})

test('Select chooses a delivery time and reviews the booking', async ({ page }) => {
  await setupPage(page, { name: 'SelectDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByLabel('Delivery window', { exact: true }).click()
  await page.getByText('10 AM', { exact: true }).click()
  await page.getByText('Review booking').click()
  await expect(page.getByText('Selected', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Delivery window', { exact: true })).toContainText('10 AM')
})

test('Separator divides a ticket horizontally and the seat vertically', async ({
  page,
}) => {
  await setupPage(page, { name: 'SeparatorDemoFixture', type: 'useCase' })
  const rule = await page.getByTestId('ticket-rule').boundingBox()
  const seat = await page.getByTestId('seat-rule').boundingBox()
  expect(rule!.width).toBeGreaterThan(rule!.height)
  expect(seat!.height).toBeGreaterThan(seat!.width)
})

test('Shapes explains three levels of trail difficulty', async ({ page }) => {
  await setupPage(page, { name: 'ShapesDemoFixture', type: 'useCase' })
  await expect(page.getByText('Easy', { exact: true })).toBeVisible()
  await expect(page.getByText('Intermediate', { exact: true })).toBeVisible()
  await expect(page.getByText('Advanced', { exact: true })).toBeVisible()
})

test('Sheet opens the itinerary', async ({ page }) => {
  await setupPage(page, { name: 'SheetDemoFixture', type: 'useCase' })
  for (const source of ['Package', 'UI', 'Bundle']) {
    await page.getByText(source, { exact: true }).click()
    for (const [action, item] of [
      ['Open itinerary', 'Morning train'],
      ['View tickets', 'Rail pass'],
      ['Packing list', 'Raincoat'],
    ]) {
      await page.getByText(action, { exact: true }).click()
      await expect(page.getByText(item, { exact: true })).toBeVisible()
      await page.getByText('Back to trip', { exact: true }).click()
      await expect(page.getByText(item, { exact: true })).toBeHidden()
    }
  }
})

test('Slider raises the volume by a keyboard step', async ({ page }) => {
  await setupPage(page, { name: 'SliderDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByLabel('Volume', { exact: true }).press('ArrowRight')
  await expect(page.getByText('Volume 45%')).toBeVisible()
})

test('Slot forwards a press to the ticket action', async ({ page }) => {
  await setupPage(page, { name: 'SlotDemoFixture', type: 'useCase' })
  await page.getByRole('button', { name: 'Add ticket' }).click()
  await expect(page.getByText('Tickets in basket · 2')).toBeVisible()
})

test('Spacer separates order items from their quantity and total', async ({ page }) => {
  await setupPage(page, { name: 'SpacerDemoFixture', type: 'useCase' })
  const item = await page.getByText('Gallery tickets').boundingBox()
  const quantity = await page.getByText('× 2').boundingBox()
  const total = await page.getByText('Total £24').boundingBox()
  expect(quantity!.x).toBeGreaterThan(item!.x + item!.width)
  expect(total!.y).toBeGreaterThan(item!.y + item!.height)
})

test('Stacks saves the featured walk', async ({ page }) => {
  await setupPage(page, { name: 'StacksDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Save walk', { exact: true }).click()
  await expect(page.getByText('On your list', { exact: true })).toBeVisible()
})

test('Surface selects express delivery', async ({ page }) => {
  await setupPage(page, { name: 'SurfaceDemoFixture', type: 'useCase' })
  await page.getByText('Express', { exact: true }).click()
  await expect(page.getByText('Delivery method · Express', { exact: true })).toBeVisible()
})

test('Switch pauses automatic syncing', async ({ page }) => {
  await setupPage(page, { name: 'SwitchDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByRole('switch', { name: 'Automatic sync' }).click()
  await expect(page.getByText('Sync paused')).toBeVisible()
})

test('Tabs reveals the dinner menu', async ({ page }) => {
  await setupPage(page, { name: 'TabsDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Dinner', { exact: true }).click()
  await expect(page.getByText('Mushroom risotto', { exact: true })).toBeVisible()
})

test('Text preserves heading levels and inline emphasis', async ({ page }) => {
  await setupPage(page, { name: 'TextDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await expect(page.getByRole('heading', { level: 1, name: 'Seabirds' })).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 6, name: 'Breeding plumage' })
  ).toBeVisible()
  await expect(page.getByText('white cheeks')).toBeVisible()
})

test('Theme changes the scheme of a bilingual sign', async ({ page }) => {
  await setupPage(page, { name: 'ThemeDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  const sign = page.getByText('Next stop · Kyoto', { exact: true })
  const day = await sign.evaluate((element) => getComputedStyle(element).color)
  await page.getByText('Use night colours', { exact: true }).click()
  await expect(sign).not.toHaveCSS('color', day)
  await expect(page.getByText('Use day colours', { exact: true })).toBeVisible()
})

test('ThestralUIProvider switches only the reader to day mode', async ({ page }) => {
  await setupPage(page, { name: 'ThestralUIProviderDemoFixture', type: 'useCase' })
  const reader = page.getByText(/^(Night|Day) reading$/).locator('..')
  const host = page.getByText('Host application')
  const night = await reader.evaluate(
    (element) => getComputedStyle(element).backgroundColor
  )
  const hostColor = await host.evaluate((element) => getComputedStyle(element).color)
  await page.getByText('Change reader theme', { exact: true }).click()
  await expect(reader).not.toHaveCSS('background-color', night)
  await expect(host).toHaveCSS('color', hostColor)
  await expect(page.getByText('Day reading', { exact: true })).toBeVisible()
})

test('Toast offers undo after archiving a note', async ({ page }) => {
  await setupPage(page, { name: 'ToastDemoFixture', type: 'useCase' })
  await checkSources(page, 3)
  await page.getByText('Archive note', { exact: true }).click()
  await expect(page.getByText('Note archived', { exact: true })).toBeVisible()
  await expect(page.getByText('In archive', { exact: true })).toBeVisible()
  await page.getByText('Undo', { exact: true }).click()
  await expect(page.getByText('In inbox', { exact: true })).toBeVisible()
})

test('ToggleGroup centres the paragraph', async ({ page }) => {
  await setupPage(page, { name: 'ToggleGroupDemoFixture', type: 'useCase' })
  await checkSources(page, 2)
  const center = page.getByLabel('center', { exact: true })
  await center.click()
  await expect(center).toHaveAttribute('aria-pressed', 'true')
})

test('Tooltip explains the zoom action on hover', async ({ page }) => {
  await setupPage(page, { name: 'TooltipDemoFixture', type: 'useCase' })
  const zoom = page.getByRole('button', { name: 'Zoom in' })
  await zoom.hover()
  await expect(page.getByText('Zoom in', { exact: true }).first()).toBeVisible()
  await zoom.click()
  await expect(page.getByText('Map scale · 125%')).toBeVisible()
})

test('VisuallyHidden reveals the itinerary descriptions on request', async ({ page }) => {
  await setupPage(page, { name: 'VisuallyHiddenDemoFixture', type: 'useCase' })
  const hint = page.getByText('Change trains at', { exact: true })
  await expect(hint).toHaveCSS('width', '1px')
  await page.getByText('Show descriptions').click()
  await expect(hint).toBeVisible()
  expect((await hint.boundingBox())!.width).toBeGreaterThan(1)
})

test('ZIndexStack pins the annotation above the preview', async ({ page }) => {
  await setupPage(page, { name: 'ZIndexStackDemoFixture', type: 'useCase' })
  await page.getByText('Pin note', { exact: true }).click()
  await expect(page.getByText('Pinned at 10', { exact: true })).toBeVisible()
})
