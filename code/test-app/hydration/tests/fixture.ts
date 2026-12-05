import { expect, test as base } from '@playwright/test'

export const test = base.extend<{
  openServerPage: (path: string) => Promise<() => Promise<void>>
}>({
  openServerPage: async ({ page }, run) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await run(async (path) => {
      // Keep the actual production script pending while the test reads the server paint.
      const release = Promise.withResolvers<void>()
      await page.route('**/client.js', async (route) => {
        await release.promise
        await route.continue()
      })
      await page.goto(`http://127.0.0.1:${process.env.HYDRATION_PORT}${path}`, {
        waitUntil: 'commit',
      })
      const fixture = page.locator('#fixture')
      await expect(fixture).toHaveAttribute('aria-busy', 'true')
      const original = await fixture.elementHandle()
      return async () => {
        release.resolve()
        await expect(fixture).toHaveAttribute('aria-busy', 'false')
        expect(await original!.evaluate((node) => node.isConnected)).toBe(true)
      }
    })
    expect(errors).toEqual([])
  },
})
