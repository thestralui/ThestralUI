import { expect, test } from '@playwright/test'

test.describe('ToggleGroup + XGroup integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=ToggleGroupXGroupCase')
    await page.waitForLoadState('networkidle')
  })

  test.describe('Pattern A: XGroup.Item wraps ToggleGroup.Item', () => {
    test('clicking item changes toggle value', async ({ page }) => {
      const leftButton = page.getByTestId('pattern-a-left')
      await leftButton.waitFor({ state: 'visible' })

      // initial state should be off
      const initialState = await leftButton.getAttribute('data-state')
      expect(initialState).toBe('off')

      // click to toggle on
      await leftButton.click()
      await page.waitForTimeout(100)

      const stateAfterClick = await leftButton.getAttribute('data-state')
      expect(stateAfterClick).toBe('on')
    })

    test('clicking different items changes selection', async ({ page }) => {
      const leftButton = page.getByTestId('pattern-a-left')
      const centerButton = page.getByTestId('pattern-a-center')
      await leftButton.waitFor({ state: 'visible' })

      await leftButton.click()
      await page.waitForTimeout(100)
      expect(await leftButton.getAttribute('data-state')).toBe('on')
      expect(await centerButton.getAttribute('data-state')).toBe('off')

      await centerButton.click()
      await page.waitForTimeout(100)
      expect(await leftButton.getAttribute('data-state')).toBe('off')
      expect(await centerButton.getAttribute('data-state')).toBe('on')
    })

    test('XGroup properly applies radius styles to items', async ({ page }) => {
      const leftButton = page.getByTestId('pattern-a-left')
      const centerButton = page.getByTestId('pattern-a-center')
      const rightButton = page.getByTestId('pattern-a-right')
      await leftButton.waitFor({ state: 'visible' })

      // first item: should have left border radius, zeroed right
      const leftStyles = await leftButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      // first item should have zero right radii
      expect(parseFloat(leftStyles.borderTopRightRadius)).toBe(0)
      expect(parseFloat(leftStyles.borderBottomRightRadius)).toBe(0)

      // center item: should have all corners zeroed
      const centerStyles = await centerButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      expect(parseFloat(centerStyles.borderTopLeftRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderBottomLeftRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderTopRightRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderBottomRightRadius)).toBe(0)

      // last item: should have zero left radii
      const rightStyles = await rightButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      expect(parseFloat(rightStyles.borderTopLeftRadius)).toBe(0)
      expect(parseFloat(rightStyles.borderBottomLeftRadius)).toBe(0)
    })
  })

  test.describe('Pattern B: ToggleGroup.Item asChild wraps XGroup.Item', () => {
    test('clicking item changes toggle value', async ({ page }) => {
      const leftButton = page.getByTestId('pattern-b-left')
      await leftButton.waitFor({ state: 'visible' })

      // click to toggle on
      await leftButton.click()
      await page.waitForTimeout(100)

      // verify toggle group value changed via data-state or aria-pressed
      const stateAfterClick = await leftButton.getAttribute('data-state')
      expect(stateAfterClick).toBe('on')
    })

    test('clicking different items changes selection', async ({ page }) => {
      const leftButton = page.getByTestId('pattern-b-left')
      const centerButton = page.getByTestId('pattern-b-center')
      await leftButton.waitFor({ state: 'visible' })

      await leftButton.click()
      await page.waitForTimeout(100)
      expect(await leftButton.getAttribute('data-state')).toBe('on')
      expect(await centerButton.getAttribute('data-state')).toBe('off')

      await centerButton.click()
      await page.waitForTimeout(100)
      expect(await leftButton.getAttribute('data-state')).toBe('off')
      expect(await centerButton.getAttribute('data-state')).toBe('on')
    })

    test('XGroup properly applies radius styles through asChild chain', async ({
      page,
    }) => {
      const leftButton = page.getByTestId('pattern-b-left')
      const centerButton = page.getByTestId('pattern-b-center')
      const rightButton = page.getByTestId('pattern-b-right')
      await leftButton.waitFor({ state: 'visible' })

      // first item: should have left border radius preserved, zeroed right
      const leftStyles = await leftButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      expect(parseFloat(leftStyles.borderTopRightRadius)).toBe(0)
      expect(parseFloat(leftStyles.borderBottomRightRadius)).toBe(0)

      // center item: should have all corners zeroed
      const centerStyles = await centerButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      expect(parseFloat(centerStyles.borderTopLeftRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderBottomLeftRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderTopRightRadius)).toBe(0)
      expect(parseFloat(centerStyles.borderBottomRightRadius)).toBe(0)

      // last item: should have zero left radii
      const rightStyles = await rightButton.evaluate((el) => {
        const style = window.getComputedStyle(el)
        return {
          borderTopLeftRadius: style.borderTopLeftRadius,
          borderBottomLeftRadius: style.borderBottomLeftRadius,
          borderTopRightRadius: style.borderTopRightRadius,
          borderBottomRightRadius: style.borderBottomRightRadius,
        }
      })
      expect(parseFloat(rightStyles.borderTopLeftRadius)).toBe(0)
      expect(parseFloat(rightStyles.borderBottomLeftRadius)).toBe(0)
    })
  })
})

test('XGroup lays out items horizontally and YGroup lays them out vertically', async ({
  page,
}) => {
  await page.goto('/?test=GroupFixture')
  const left = await page.getByRole('button', { name: 'Left', exact: true }).boundingBox()
  const right = await page
    .getByRole('button', { name: 'Right', exact: true })
    .boundingBox()
  const first = await page.getByText('First entry', { exact: true }).boundingBox()
  const second = await page.getByText('Second entry', { exact: true }).boundingBox()
  if (!left || !right || !first || !second) throw Error('Group item has no layout box')
  expect(left.x + left.width).toBeLessThanOrEqual(right.x)
  expect(first.y + first.height).toBeLessThanOrEqual(second.y)
})

test('XGroup keeps its outer corners and one shared border in inherited RTL', async ({
  page,
}) => {
  await page.goto('/?test=ToggleGroupFixture')
  const row = page.getByRole('group', { name: 'horizontal alignment' })
  const first = row.getByRole('button').first()
  const last = row.getByRole('button').last()
  await expect(first).toBeVisible()
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  await expect(first).toHaveCSS('border-top-left-radius', '0px')
  await expect(first).toHaveCSS('border-top-right-radius', /^[1-9]/)
  await expect(last).toHaveCSS('border-bottom-right-radius', '0px')
  await expect(last).toHaveCSS('border-bottom-left-radius', /^[1-9]/)
  await expect(last).toHaveCSS('border-right-width', '0px')
  await expect(last).toHaveCSS('border-left-width', '1px')

  await row.evaluate((element) => element.setAttribute('dir', 'ltr'))
  await expect(first).toHaveCSS('border-top-right-radius', '0px')
  await expect(last).toHaveCSS('border-left-width', '0px')
  await expect(last).toHaveCSS('border-right-width', '1px')
  await row.evaluate((element) => element.setAttribute('dir', 'rtl'))
  await expect(first).toHaveCSS('border-top-left-radius', '0px')
  await expect(last).toHaveCSS('border-right-width', '0px')
})
