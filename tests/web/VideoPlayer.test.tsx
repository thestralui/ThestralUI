import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test('switches between HTML and drawn controls and rejects autoplay', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'VideoPlayerCase' })
  const drawn = page.getByTestId('video-drawn')
  const video = drawn.locator('video')
  await expect(video).toBeVisible()
  await expect(video).toHaveAttribute('playsinline', '')
  const system = page.getByTestId('video-system').locator('video[controls]')
  await expect(system).toBeVisible()
  await expect(drawn.getByText('Buffering')).toHaveCount(0)
  const captions = drawn.getByRole('button', { name: 'Captions' })
  await captions.click()
  await expect(captions).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.textTracks[0]?.mode))
    .toBe('showing')
  await captions.click()
  await expect(captions).toHaveAttribute('aria-pressed', 'false')
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await drawn.getByRole('button', { name: 'Full screen' }).click()
    await expect
      .poll(() => video.evaluate((node) => document.fullscreenElement === node))
      .toBe(true)
    await expect(video).toHaveAttribute('controls', '')
    await page.evaluate(() => document.exitFullscreen())
    await expect(video).not.toHaveAttribute('controls', '')
  }
  await video.evaluate((node: HTMLVideoElement) => {
    node.play = () => {
      delete (node as Partial<HTMLVideoElement>).play
      return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
    }
  })
  const play = drawn.getByRole('button', { name: 'Play' })
  await play.click()
  await expect(play).toBeVisible()
  await play.press('Enter')
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime))
    .toBeGreaterThan(0)
  await drawn.getByRole('button', { name: 'Pause' }).click()
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.paused))
    .toBe(true)
  await drawn.getByRole('button', { name: 'Mute' }).click()
  expect(await video.evaluate((node: HTMLVideoElement) => node.muted)).toBe(true)
  await expect
    .poll(() =>
      video.evaluate((node: HTMLMediaElement) => {
        const track = node.textTracks[0]
        if (!track) return null
        track.mode = 'hidden'
        const cue = track.cues?.[0] as VTTCue | undefined
        return cue && [cue.text, cue.startTime, cue.endTime === node.duration]
      })
    )
    .toEqual(['A golden sun rises over blue water.', 0, true])
  await drawn.getByRole('button', { name: 'Transcript' }).click()
  await expect(drawn.getByText('A golden sun rises over blue water.')).toBeVisible()
})
