import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('filters images and releases previews on replacement and removal', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'MediaPickerCase' })
  const input = page.getByTestId('media-system')
  await expect(input).toHaveAttribute('accept', 'image/*')
  await expect(page.locator('input[hidden][type=file]')).toHaveAttribute(
    'accept',
    'image/*,video/*'
  )
  await expect(page.locator('input[hidden][type=file]')).toBeHidden()
  const tile = page.getByRole('listitem').filter({ hasText: 'Beach.mp4' })
  const bounds = await tile.boundingBox()
  for (const badge of [tile.getByText('01:33'), tile.getByRole('button')]) {
    await expect(badge).toBeVisible()
    const box = (await badge.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(bounds!.x)
    expect(box.y).toBeGreaterThanOrEqual(bounds!.y)
    expect(box.x + box.width).toBeLessThanOrEqual(bounds!.x + bounds!.width)
    expect(box.y + box.height).toBeLessThanOrEqual(bounds!.y + bounds!.height)
  }
  const photo = {
    name: 'portrait.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGKsAAAAASUVORK5CYII=',
      'base64'
    ),
  }
  const preview = page.locator('img[src^="blob:"]')
  const released = (url: string) =>
    page.evaluate(async (value) => {
      try {
        await fetch(value)
        return false
      } catch {
        return true
      }
    }, url)
  await input.setInputFiles(photo)
  await expect(preview).toBeVisible()
  const first = (await preview.getAttribute('src'))!
  await input.setInputFiles(photo)
  await expect.poll(() => released(first)).toBe(true)
  const second = (await preview.getAttribute('src'))!
  await page.getByRole('button', { name: /Remove .*portrait/ }).click()
  await expect(preview).toHaveCount(0)
  await expect.poll(() => released(second)).toBe(true)
})
