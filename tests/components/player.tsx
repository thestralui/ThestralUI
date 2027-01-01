import '@testing-library/jest-dom'
import { act, fireEvent, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createRef, type ComponentType } from 'react'
import type { EngineProps, PlayerHandle, PlayerProps } from 'thestralui/audio-player'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
export function playerFixture(
  Player: ComponentType<PlayerProps>,
  initial: Partial<PlayerProps> & { poster?: string } = {}
) {
  const change = vi.fn(),
    mute = vi.fn(),
    ended = vi.fn(),
    progress = vi.fn(),
    error = vi.fn()
  const seekTo = vi.fn()
  const ref = createRef<PlayerHandle>()
  let host: EngineProps
  function Engine(props: EngineProps) {
    host = props
    return null
  }
  const scene = (extra: Partial<PlayerProps>) => (
    <ThestralUIProvider config={config}>
      <Player
        label="Lesson"
        engine={Engine}
        source="https://example.org/lesson"
        ref={ref}
        onPlayingChange={change}
        onMutedChange={mute}
        onEnded={ended}
        onProgress={progress}
        onError={error}
        transcript="Read along"
        {...initial}
        {...extra}
      />
    </ThestralUIProvider>
  )
  const view = render(scene({}))
  return {
    view,
    change,
    mute,
    seekTo,
    progress,
    error,
    ended,
    ref,
    get host() {
      return host
    },
    props: (extra: Partial<PlayerProps>) => view.rerender(scene(extra)),
    press: (name: string) => fireEvent.click(view.getByRole('button', { name })),
    intent: (playing: boolean, cause: 'user' | 'command' | 'interruption' | 'end') =>
      act(() => host.onIntent({ playing, revision: host.revision, cause })),
  }
}

export function checkRefusal(Player: ComponentType<PlayerProps>) {
  const f = playerFixture(Player, { playing: false, muted: false })
  const initial = f.host
  f.press('Play')
  expect(f.change).toHaveBeenCalledExactlyOnceWith(true)
  expect(f.host.playing).toBe(false)
  expect(f.host.revision).toBeGreaterThan(initial.revision)
  f.press('Mute')
  expect(f.mute).toHaveBeenCalledExactlyOnceWith(true)
  expect(f.host.muted).toBe(false)
  f.props({ playing: true })
  f.intent(true, 'command')
  act(() =>
    initial.onIntent({ revision: initial.revision, playing: false, cause: 'user' })
  )
  expect(f.change).toHaveBeenCalledTimes(1)
  f.intent(false, 'interruption')
  f.props({ playing: true })
  expect(f.host.playing).toBe(false)
  expect(f.change).toHaveBeenLastCalledWith(false)
  f.props({ playing: true, disabled: true })
  expect(f.view.queryByRole('button', { name: 'Play' })).toBeNull()
  f.props({ playing: true })
  expect(f.host.playing).toBe(false)
  expect(f.change).toHaveBeenCalledTimes(2)
  f.props({ playing: false })
  f.props({ playing: true })
  expect(f.host.playing).toBe(true)
}

export function checkSeek(Player: ComponentType<PlayerProps>) {
  const f = playerFixture(Player, {
    defaultPlaying: true,
    startAt: 4,
    locale: 'ar-EG-u-nu-arab',
    direction: 'rtl',
  })
  act(() => {
    f.host.bind({ seekTo: f.seekTo })
    f.ref.current!.seekTo(3)
    f.ref.current!.seekTo(99)
  })
  expect(f.seekTo).not.toHaveBeenCalled()
  act(() => f.host.onPlayback({ state: 'buffering', seconds: 4, duration: 10 }))
  expect(f.seekTo).toHaveBeenCalledExactlyOnceWith(10)
  expect(f.progress).toHaveBeenLastCalledWith(10, 10)
  expect(f.view.getByText('٠٠:١٠ / ٠٠:١٠')).toBeVisible()
  expect(f.change).not.toHaveBeenCalled()
  f.intent(false, 'end')
  f.intent(false, 'end')
  expect(f.ended).toHaveBeenCalledTimes(1)
  expect(f.change).toHaveBeenCalledExactlyOnceWith(false)
  f.press('Replay')
  expect(f.seekTo).toHaveBeenLastCalledWith(0)
  f.intent(false, 'end')
  expect(f.ended).toHaveBeenCalledTimes(2)
  f.props({ disabled: true })
  act(() => f.ref.current!.seekTo(7))
  expect(f.seekTo).toHaveBeenCalledTimes(2)
}
