import { act, cleanup } from '@testing-library/react'
import { AudioPlayer } from 'thestralui/audio-player'
import { afterEach, expect, test, vi } from 'vitest'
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

test('keeps a blocked browser player usable and ignores a late play denial', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  try {
    play.mockRejectedValueOnce(new DOMException('Blocked', 'NotAllowedError'))
    const f = playerFixture(AudioPlayer, { engine: undefined, native: false })
    const first = f.view.container.querySelector('audio')!
    await act(async () => f.press('Play'))
    expect(f.change.mock.calls).toEqual([[true], [false]])
    expect(f.error).toHaveBeenCalledExactlyOnceWith('interrupted')
    expect(f.view.getByRole('status')).toHaveTextContent('Playback interrupted')
    let reject!: () => void
    play.mockReturnValueOnce(
      new Promise<void>((_, fail) => {
        reject = fail
      })
    )
    f.press('Play')
    expect(f.view.getByRole('status')).not.toHaveTextContent('Playback interrupted')
    play.mockResolvedValueOnce()
    f.props({ source: 'https://example.org/new' })
    expect(first).not.toHaveAttribute('src')
    expect(load).toHaveBeenCalledTimes(1)
    await act(async () => reject())
    expect(f.error).toHaveBeenCalledTimes(1)
    expect(f.view.getByRole('button', { name: 'Pause' })).toBeVisible()
    f.props({ source: 'http://example.org/cleartext' })
    expect(f.error).toHaveBeenLastCalledWith('unsupported')
    expect(f.view.container.querySelector('audio')).toBeNull()
    f.view.unmount()
  } finally {
    play.mockRestore()
    pause.mockRestore()
    load.mockRestore()
  }
})
