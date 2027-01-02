import { act, cleanup } from '@testing-library/react'
import { VideoPlayer } from 'thestralui/video-player'
import { afterEach, expect, test } from 'vitest'
import { checkRefusal, checkSeek, playerFixture } from './player'

afterEach(cleanup)
test('respects owner refusal and latches interruptions', () => checkRefusal(VideoPlayer))
test('clamps pending seeks and reports one end per play', () => checkSeek(VideoPlayer))
test('leaves system controls above the poster and rejects late fullscreen edits', () => {
  const poster = 'https://example.org/poster.jpg'
  const f = playerFixture(VideoPlayer, { native: ['web'], poster })
  expect(f.host.poster).toBe(poster)
  expect(f.view.container.querySelector('img')).toBeNull()
  f.props({ native: false })
  expect(f.view.container.querySelector('img')).toHaveAttribute('src', poster)
  f.props({ disabled: true })
  expect(f.host.disabled).toBe(true)
  const before = f.host.revision
  f.intent(true, 'user')
  expect(f.host.playing).toBe(false)
  expect(f.host.revision).toBeGreaterThan(before)
  expect(f.change).not.toHaveBeenCalled()
  const paused = f.host.revision
  act(() => f.host.onMutedChange(true, paused))
  expect(f.host.revision).toBeGreaterThan(paused)
  expect(f.mute).not.toHaveBeenCalled()
})
test('restores refused system controls without treating buffering or acknowledgements as edits', () => {
  const f = playerFixture(VideoPlayer, { native: ['web'], playing: true, muted: true })
  expect(f.host.systemControls).toBe(true)
  f.intent(false, 'user')
  expect(f.host.playing).toBe(true)
  expect(f.change).toHaveBeenCalledExactlyOnceWith(false)
  act(() => f.host.onMutedChange(true, f.host.revision))
  expect(f.mute).not.toHaveBeenCalled()
  act(() => f.host.onMutedChange(false, f.host.revision))
  expect(f.mute).toHaveBeenCalledExactlyOnceWith(false)
  expect(f.host.muted).toBe(true)
  act(() => f.host.onPlayback({ state: 'buffering', seconds: 2, duration: null }))
  expect(f.host.playing).toBe(true)
  f.props({ disabled: true })
  expect(f.host.systemControls).toBe(false)
  f.props({ native: false })
  expect(f.host.playing).toBe(false)
})

test('a null source retains its poster and transcript but no playback controls', () => {
  const f = playerFixture(VideoPlayer, {
    source: null,
    poster: 'https://example.org/poster.jpg',
  })
  expect(f.view.container.querySelector('img')).toHaveAttribute(
    'src',
    'https://example.org/poster.jpg'
  )
  expect(f.view.queryByRole('button', { name: 'Play' })).toBeNull()
  f.press('Transcript')
  expect(f.view.getByText('Read along')).toBeVisible()
})

test('never resumes from the background or source loss without a fresh play action', () => {
  const f = playerFixture(VideoPlayer, { playing: true })
  const visibility = (hidden: boolean) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  try {
    visibility(true)
    expect(f.host.playing).toBe(false)
    expect(f.change).toHaveBeenCalledExactlyOnceWith(false)
    visibility(false)
    expect(f.host.playing).toBe(false)
    f.press('Play')
    expect(f.host.playing).toBe(true)
    f.props({ source: null })
    expect(f.change.mock.calls).toEqual([[false], [false]])
    f.props({ source: 'https://example.org/new' })
    expect(f.host.playing).toBe(false)
    f.props({ playing: false })
    f.props({ playing: true })
    expect(f.host.playing).toBe(true)
  } finally {
    Reflect.deleteProperty(document, 'hidden')
  }
})
