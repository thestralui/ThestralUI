import { expect, test } from '@playwright/test'
import { median } from '../../apps/benchmarks/benchmark-statistics'
import { setupPage } from './test-utils'

test('compare mount and scroll frame drops across 1,000 rows', async ({ page }) => {
  await setupPage(page, { name: 'FastListBench', type: 'useCase' })
  const samples = {
    FastList: { mountMs: [] as number[], droppedFrames: [] as number[] },
    FlatList: { mountMs: [] as number[], droppedFrames: [] as number[] },
  }
  const kinds = ['FastList', 'FlatList'] as const

  let run = 0
  for (let pass = 0; pass < 4; pass++) {
    for (const kind of pass % 2 === 0 ? kinds : [...kinds].reverse()) {
      await page.getByRole('button', { name: kind, exact: true }).click()
      const result = page.getByTestId(`result-${kind}-${++run}`)
      await expect(result).toHaveText(/^\d+\.\d+ ms, \d+ missed JS frames$/)
      await expect(page.getByText('Row 1000', { exact: true })).toBeInViewport()
      const [mount, drops] = (await result.innerText()).split(', ')
      expect(parseFloat(mount!)).toBeGreaterThan(0)
      if (pass > 0) {
        samples[kind].mountMs.push(parseFloat(mount!))
        samples[kind].droppedFrames.push(parseInt(drops!, 10))
      }
    }
  }
  for (const kind of kinds) {
    console.log(
      `${kind}: ${median(samples[kind].mountMs)} ms mount, ` +
        `${median(samples[kind].droppedFrames)} missed JS frames (median of 3)`
    )
  }
  await test.info().attach('list-measurements', {
    body: JSON.stringify(samples),
    contentType: 'application/json',
  })
})
