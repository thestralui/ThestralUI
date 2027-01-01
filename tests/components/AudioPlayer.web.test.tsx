import { act, cleanup } from '@testing-library/react'
import { AudioPlayer } from 'thestralui/audio-player'
import { afterEach, expect, test } from 'vitest'
import { checkRefusal, checkSeek, playerFixture } from './player'

afterEach(cleanup)

test('respects owner refusal and latches interruptions', () => checkRefusal(AudioPlayer))
test('clamps pending seeks and reports one end per play', () => checkSeek(AudioPlayer))
test('leaves the transcript reachable on error and drops events from replaced engines', () => {
  const f = playerFixture(AudioPlayer)
  const first = f.host
  act(() => first.onError('network'))
  f.press('Transcript')
  expect(f.view.getByText('Read along')).toBeVisible()
  f.press('Try again')
  act(() => first.onError('unsupported'))
  expect(f.error).toHaveBeenCalledExactlyOnceWith('network')
  const second = f.host
  f.props({ source: 'https://example.org/audio', startAt: 8 })
  expect(f.host.startAt).toBe(8)
  f.props({ source: 'https://example.org/audio', startAt: 2 })
  expect(f.host.startAt).toBe(8)
  act(() => second.onPlayback({ seconds: 10, duration: 10, state: 'ended' }))
  expect(f.progress).not.toHaveBeenCalled()
})

test('re-arms completion when a controlled player is restarted from props', () => {
  const f = playerFixture(AudioPlayer, { playing: true })
  act(() => {
    f.host.bind({ seekTo: f.seekTo })
    f.host.onPlayback({ state: 'ended', seconds: 12, duration: 12 })
  })
  f.intent(false, 'end')
  f.props({ playing: false })
  f.press('Replay')
  expect(f.seekTo).not.toHaveBeenCalled()
  f.props({ playing: true })
  expect(f.seekTo).toHaveBeenCalledExactlyOnceWith(0)
  f.intent(false, 'end')
  expect(f.ended).toHaveBeenCalledTimes(2)
})
