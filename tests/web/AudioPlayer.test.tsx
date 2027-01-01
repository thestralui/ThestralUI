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
  const thumb = drawn.getByRole('slider').first()
  await expect(thumb).toBeVisible()
  await expect
    .poll(() => thumb.evaluate((node) => node.getBoundingClientRect().height))
    .toBeGreaterThan(10)
  await thumb.press('ArrowRight')
  await expect
    .poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime))
    .toBeGreaterThan(0)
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
  await expect
    .poll(() =>
      audio.evaluate((node: HTMLMediaElement) => {
        const track = node.textTracks[0]
        if (!track) return null
        track.mode = 'hidden'
        const cue = track.cues?.[0] as VTTCue | undefined
        return cue && [cue.text, cue.startTime, cue.endTime === node.duration]
      })
    )
    .toEqual(['Four soft chimes rise in pitch.', 0, true])
  await drawn.getByRole('button', { name: 'Transcript' }).click()
  await expect(drawn.getByText('Four soft chimes rise in pitch.')).toBeVisible()
})
