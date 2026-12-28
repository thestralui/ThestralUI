import { expect, test, type Page } from '@playwright/test'
import { families, schemes, viewports } from './matrix'

async function expectRecordActions(page: Page) {
  const inspect = page.getByRole('menuitem', { name: 'Inspect record' })
  await expect(inspect).toBeVisible()
  await expect(inspect.locator('svg')).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Read only' })).toBeDisabled()
  await expect(page.getByRole('menuitem', { name: 'Remove record' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Move to' })).toHaveAttribute(
    'aria-haspopup',
    'menu'
  )
  await expect(page.getByRole('menuitemcheckbox', { name: 'Pinned' })).toBeChecked()
  await expect(page.getByRole('menuitemcheckbox', { name: 'Archived' })).not.toBeChecked()
}

const states: Record<keyof typeof families, (page: Page) => Promise<void>> = {
  async Accordion(page) {
    const trigger = page.getByRole('button', { name: /Inspection details/ })
    await trigger.click()
    await expect(page.getByText(/Panel contents are visible/)).toBeVisible()
  },
  async Alert(page) {
    await expect(
      page.getByRole('status').filter({ hasText: 'Saving draft' })
    ).toBeVisible()
    await expect(
      page.getByRole('status').filter({ hasText: 'Changes saved' })
    ).toBeVisible()
    const warning = page.getByRole('alert').filter({ hasText: 'Your session expires' })
    await expect(
      warning.getByRole('button', { name: 'Dismiss expiry warning' })
    ).toBeVisible()
    const error = page.getByRole('alert').filter({ hasText: 'Upload failed' })
    await error.getByRole('button', { name: 'Show details' }).click()
    await expect(error).toContainText('report.pdf exceeds the 10 MB limit.')
  },
  async AlertDialog(page) {
    await page.getByRole('button', { name: 'Show Alert' }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
  },
  async Anchor(page) {
    const link = page.getByTestId('test-anchor')
    await link.focus()
    await expect(link).toBeFocused()
    await expect(page.getByRole('link', { name: 'hi' })).toHaveCount(2)
  },
  async AspectRatio(page) {
    const image = page.getByRole('img', { name: 'Two color bands in a landscape frame' })
    await expect(image).toBeVisible()
    const frame = await page.getByTestId('aspect-ratio-frame').boundingBox()
    const square = await page.getByTestId('aspect-ratio-square').boundingBox()
    expect(frame!.width / frame!.height).toBeCloseTo(16 / 9)
    expect(await image.boundingBox()).toEqual(frame)
    expect(square!.width).toBeGreaterThan(0)
    expect(square!.height).toEqual(square!.width)
  },
  async Avatar(page) {
    await expect(page.getByRole('img', { name: 'First profile' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Second profile' })).toBeVisible()
    const first = await page.getByRole('img', { name: 'First profile' }).boundingBox()
    const second = await page.getByRole('img', { name: 'Second profile' }).boundingBox()
    expect(first!.width).toBeGreaterThan(second!.width)
    expect(first!.width).toBe(first!.height)
    expect(second!.width).toBe(second!.height)
  },
  async Badge(page) {
    for (const label of ['New', 'In review', 'Archived']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible()
    }
    await expect(page.getByRole('status', { name: 'Online' })).toBeVisible()
    await expect(page.getByRole('status', { name: '120 unread messages' })).toHaveText(
      '99+'
    )
  },
  async Breadcrumbs(page) {
    const rtl = page.getByRole('navigation', { name: 'موقع الدليل' })
    await expect(rtl).toHaveAttribute('dir', 'rtl')
    await expect(rtl.getByTestId('symbol-left')).toBeVisible()
    const trail = page.getByRole('navigation', { name: 'Guide location' })
    await expect(trail.locator('[aria-current="page"]')).toHaveText('Wetlands')
    await trail.getByRole('button', { name: 'Show more pages' }).click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeInViewport({ ratio: 1 })
    await expect(menu.getByRole('menuitem', { name: 'Field guides' })).toBeVisible()
    await expect(menu.getByRole('menuitem', { name: 'Birds' })).toBeVisible()
  },
  async Button(page) {
    const button = page.getByRole('button', { name: 'Outlined', exact: true })
    await button.focus()
    await expect(button).toBeFocused()
    await expect(
      page.getByRole('button', { name: 'Disabled', exact: true })
    ).toBeDisabled()
    for (const name of ['Leading icon', 'Trailing icon', 'Composed icon']) {
      await expect(page.getByRole('button', { name }).locator('svg')).toBeVisible()
    }
    const large = await page.getByRole('button', { name: 'Leading icon' }).boundingBox()
    const compact = await page.getByRole('button', { name: 'Compact' }).boundingBox()
    expect(large!.height).toBeGreaterThan(compact!.height)
  },
  async Card(page) {
    await page.getByRole('button', { name: 'Inspect entries' }).first().focus()
    await expect(page.getByText('Record summary').first()).toBeVisible()
    await expect(page.getByText('Review summary')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Record chart' })).toHaveCount(2)
    const first = await page.getByTestId('summary-card-md').boundingBox()
    const second = await page.getByTestId('summary-card-lg').boundingBox()
    if (page.viewportSize()!.width === viewports.phone.width) {
      expect(second!.y).toBeGreaterThan(first!.y + first!.height)
    } else {
      expect(second!.x).toBeGreaterThan(first!.x + first!.width)
    }
  },
  async Checkbox(page) {
    const checkbox = page.getByRole('checkbox').first()
    await checkbox.click()
    await expect(checkbox).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Reviewed' })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Locked' })).toBeDisabled()
  },
  async Chip(page) {
    const reviewed = page.getByRole('button', { name: 'Reviewed' })
    await reviewed.click()
    await expect(reviewed).toHaveAttribute('aria-pressed', 'true')
    await expect(reviewed.locator('svg')).toBeVisible()
    const topics = page.getByRole('group', { name: 'Topics' })
    const design = topics.getByRole('button', { name: 'Design', exact: true })
    await expect(design).toHaveAttribute('aria-pressed', 'true')
    await design.focus()
    await design.press('ArrowRight')
    const research = topics.getByRole('button', { name: 'Research', exact: true })
    await expect(research).toBeFocused()
    await research.press('Delete')
    await expect(research).toHaveCount(0)
    await expect(
      topics.getByRole('button', { name: 'Writing', exact: true })
    ).toBeFocused()
    await expect(
      topics.getByRole('button', { name: 'Archived', exact: true })
    ).toBeDisabled()
    const priority = page.getByRole('group', { name: 'Priority' })
    await priority.getByRole('button', { name: 'High' }).click()
    await expect(priority.getByRole('button', { name: 'High' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(priority.getByRole('button', { name: 'Normal' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  },
  async ContextMenu(page) {
    await page.getByText('Context target').click({ button: 'right' })
    await expect(page.getByText('Inspect record')).toBeVisible()
    await expectRecordActions(page)
  },
  async Dialog(page) {
    await page.getByRole('button', { name: 'Show Dialog' }).click()
    await page.getByLabel('Name', { exact: true }).fill('Ada')
    await expect(page.getByRole('dialog')).toBeVisible()
  },
  async Empty(page) {
    const state = page.getByRole('group', { name: 'No saved trails' })
    await expect(state.getByRole('heading', { level: 2 })).toHaveText('No saved trails')
    await expect(state.locator('[aria-hidden="true"] svg')).toBeVisible()
    const save = state.getByRole('button', { name: 'Save Cedar Loop' })
    await save.click()
    await expect(page.getByText('Cedar Loop', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Remove trail' }).click()
    await save.focus()
    await expect(save).toBeFocused()
  },
  async Field(page) {
    await page.getByPlaceholder('Contact address').fill('ada@invalid.test')
    await page.getByPlaceholder('Next field').focus()
    await expect(page.getByText('Expected the example.com domain')).toBeVisible()
  },
  async Forms(page) {
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com')
    await page.getByRole('button', { name: 'Submit' }).focus()
    await expect(page.getByText('Ready', { exact: true })).toBeVisible()
  },
  async Group(page) {
    await page.getByRole('button', { name: 'Last item' }).focus()
    await expect(page.getByText('Item details')).toBeVisible()
  },
  async Headings(page) {
    await expect(page.getByRole('heading', { name: 'Level one' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Level six' })).toBeVisible()
  },
  async Image(page) {
    const image = page.getByRole('img')
    await expect(image).toBeVisible()
    await expect(image).toHaveCSS('width', '200px')
    await expect(image).toHaveCSS('height', '300px')
  },
  async Inputs(page) {
    const input = page.getByPlaceholder('Record details')
    await input.fill('First line\nSecond line')
    await expect(input).toBeFocused()
  },
  async Kbd(page) {
    const apple = page.getByTestId('kbd-apple')
    const pc = page.getByTestId('kbd-pc')
    const literal = page.getByTestId('kbd-literal')
    await expect(apple.getByText('⌘⇧P', { exact: true })).toBeVisible()
    await expect(pc.getByText('Ctrl+Shift+P', { exact: true })).toBeVisible()
    await expect(pc).toHaveCSS('direction', 'ltr')
    await expect(literal).toHaveText('Esc')
    const large = await apple.boundingBox()
    const medium = await pc.boundingBox()
    const small = await literal.boundingBox()
    expect(large!.height).toBeGreaterThan(medium!.height)
    expect(medium!.height).toBeGreaterThan(small!.height)
  },
  async Label(page) {
    await page.getByText('Notify on review', { exact: true }).click()
    await expect(page.getByRole('switch', { name: 'Notify on review' })).toBeChecked()
    await page.getByText('Name', { exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
  },
  async LinearGradient(page) {
    await expect
      .poll(() =>
        page
          .locator('#root .is_View:empty')
          .evaluateAll(
            (views) =>
              views.filter((view) =>
                getComputedStyle(view).backgroundImage.startsWith('linear-gradient(')
              ).length
          )
      )
      .toBe(2)
    for (const [id, variables] of [
      ['palette-gradient', ['--c-color-teal-700', '--c-color-teal-200']],
      ['theme-gradient', ['--background', '--color']],
    ] as const) {
      const { image, stops } = await page
        .getByTestId(id)
        .evaluate((frame, properties) => {
          const image = getComputedStyle(frame.firstElementChild!).backgroundImage
          const sample = document.createElement('span')
          frame.appendChild(sample)
          const stops = properties.map((property) => {
            sample.style.color = `var(${property})`
            return getComputedStyle(sample).color
          })
          sample.remove()
          return { image, stops }
        }, variables)
      expect(stops[0]).not.toBe(stops[1])
      for (const stop of stops) expect(image).toContain(stop)
    }
  },
  async ListItem(page) {
    await page.getByText('Record one').hover()
    await expect(page.getByText('Record two', { exact: true }).first()).toBeVisible()
    const first = page.getByRole('listitem').first()
    await expect(first.locator('svg')).toHaveCount(2)
    await expect(first.getByText('Review available')).toBeVisible()
    await expect(page.getByText('Awaiting review')).toBeVisible()
  },
  async Menu(page) {
    await page.getByRole('button', { name: 'Open', exact: true }).click()
    await expect(page.getByText('Inspect record')).toBeVisible()
    await expectRecordActions(page)
  },
  async Popover(page) {
    await page.getByRole('button', { name: 'Open editor' }).click()
    await page.locator('#popover-note').fill('Ada')
    await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible()
  },
  async Progress(page) {
    await page.getByTestId('progress-set-90').click()
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '90')
  },
  async RadioGroup(page) {
    const radio = page.getByRole('radio').first()
    await radio.click()
    await expect(radio).toBeChecked()
  },
  async ScrollView(page) {
    await page.getByTestId('scroll-to-end-btn').click()
    await expect(page.locator('#item-49')).toBeInViewport()
  },
  async Select(page) {
    const trigger = page.locator('#long-select')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Records', { exact: true }).first()).toBeVisible()
  },
  async Separator(page) {
    await expect(
      page.locator('[role="separator"][aria-orientation="horizontal"]')
    ).toHaveCount(1)
    await expect(
      page.locator('[role="separator"][aria-orientation="vertical"]')
    ).toHaveCount(2)
  },
  async Shapes(page) {
    const circle = page.locator('#root .is_View:empty + .is_View:empty')
    await expect(circle).toHaveCSS('width', '100px')
    await expect(circle).toBeInViewport()
  },
  async Sheet(page) {
    await page.getByRole('button', { name: 'Open', exact: true }).click()
    const input = page.getByRole('textbox')
    await input.fill('Sheet content')
    await expect(input).toBeInViewport()
  },
  async Skeleton(page) {
    const photo = page.getByRole('progressbar', { name: 'Loading author photo' })
    const lines = page.getByRole('progressbar', { name: 'Loading article summary' })
    const image = page.getByRole('progressbar', { name: 'Loading article image' })
    await expect(photo).toBeVisible()
    await expect(lines).toHaveAttribute('aria-busy', 'true')
    await expect(lines.locator(':scope > *')).toHaveCount(3)
    await expect(image).toBeVisible()
  },
  async Slider(page) {
    const thumb = page.getByRole('slider').last()
    await thumb.press('End')
    await expect(thumb).toHaveAttribute('aria-valuenow', '100')
  },
  async Spinner(page) {
    const icons = page.getByRole('progressbar').locator('svg')
    await expect(icons.first()).toHaveAttribute('width', '20')
    await expect(icons.last()).toHaveAttribute('width', '36')
  },
  async Stacks(page) {
    const stacks = page.locator('#root .is_View:has(> .is_View:empty:nth-child(3))')
    await expect(stacks).toHaveCount(3)
    await expect(stacks.nth(0)).toHaveCSS('flex-direction', 'column')
    await expect(stacks.nth(1)).toHaveCSS('flex-direction', 'row')
    await expect(stacks.nth(2).locator(':scope > :first-child')).toHaveCSS(
      'position',
      'absolute'
    )
  },
  async Switch(page) {
    const toggle = page.getByRole('switch').first()
    await toggle.click()
    await expect(toggle).toBeChecked()
  },
  async Tabs(page) {
    await page.getByRole('tab', { name: 'Connections' }).click()
    await expect(page.getByRole('tabpanel')).toHaveText('Connections')
  },
  async Text(page) {
    await expect(page.locator('strong')).toHaveText('Strong')
    await expect(page.locator('em')).toHaveText('Em')
  },
  async Toast(page) {
    await page.getByTestId('toast-loading').click()
    await expect(page.getByText('Loading data...', { exact: true })).toBeVisible()
  },
  async ToggleGroup(page) {
    const toggle = page.getByLabel('Center aligned').first()
    await toggle.click()
    await expect(toggle).toHaveAttribute('data-state', 'on')
    for (const orientation of ['horizontal', 'vertical']) {
      const flags = page.getByRole('group', { name: orientation + ' flags' })
      const pin = flags.getByRole('button', { name: 'Pin' })
      const watch = flags.getByRole('button', { name: 'Watch' })
      await pin.click()
      await watch.click()
      await expect(pin).toHaveAttribute('data-state', 'on')
      await expect(watch).toHaveAttribute('data-state', 'on')
    }
  },
  async Tooltip(page) {
    await page.getByRole('button').first().hover()
    await expect(page.getByText('Top end', { exact: true }).first()).toBeVisible()
  },
}

for (const family of Object.keys(states) as (keyof typeof families)[]) {
  for (const scheme of schemes) {
    for (const [size, viewport] of Object.entries(viewports)) {
      const name = `${family}-${scheme}-${size}`
      test(name, async ({ page }) => {
        await page.setViewportSize(viewport)
        await page.emulateMedia({ colorScheme: scheme })
        await page.goto(
          `/?${families[family]}&screenshot=true&theme=${scheme}&animationDriver=css`
        )
        await expect(page.locator(`.t_${scheme}`).first()).toBeAttached()
        // screenshot mode makes the page transparent; paint the theme background so dark
        // captures show text meant for a dark page instead of the browser's white canvas
        await page.addStyleTag({
          content: 'html:root { background-color: var(--background) !important; }',
        })
        await states[family](page)
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(Array.from(document.images, (image) => image.decode()))
        })
        await expect(page).toHaveScreenshot(name + '.png')
      })
    }
  }
}
