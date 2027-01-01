import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('switches between HTML and drawn controls and rejects autoplay', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'AudioPlayerCase' })
  const drawn = page.getByTestId('audio-drawn')
  const audio = drawn.locator('audio')
  await expect(audio).toBeAttached()
  await expect(audio).not.toHaveAttribute('controls', '')
  await expect(page.getByTestId('audio-system').locator('audio[controls]')).toBeVisible()
  await audio.evaluate((node: HTMLAudioElement) => {
    node.play = () => {
      delete (node as Partial<HTMLAudioElement>).play
      return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
    }
  })
  const play = drawn.getByRole('button', { name: 'Play' })
  await play.click()
  await expect(play).toBeVisible()
  await play.press('Enter')
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.paused))
    .toBe(false)
  await drawn.getByRole('button', { name: 'Pause' }).click()
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.paused))
    .toBe(true)
  await drawn.getByRole('button', { name: 'Transcript' }).click()
  await expect(drawn.getByText('Four soft chimes rise in pitch.')).toBeVisible()
})
