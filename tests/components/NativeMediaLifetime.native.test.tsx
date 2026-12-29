import {
  configureMedia,
  createThestralUI,
  getMedia,
  setupMatchMedia,
  useReducedMotion,
} from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { afterEach, expect, test, vi } from 'vitest'
import { matchMedia } from '../../packages/thestralui/src/setup/media/matchMedia.native'
import { Activity } from 'react'
import Renderer, { act } from 'react-test-renderer'

const platform = vi.hoisted(() => ({
  width: 390,
  resize: new Set<() => void>(),
  motion: new Set<(value: boolean) => void>(),
  queries: [] as ReturnType<typeof Promise.withResolvers<boolean>>[],
}))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Dimensions: {
    get: () => ({ width: platform.width, height: 800 }),
    addEventListener: (_: string, listener: () => void) => {
      platform.resize.add(listener)
      return { remove: () => platform.resize.delete(listener) }
    },
  },
  AccessibilityInfo: {
    isReduceMotionEnabled: () => {
      const query = Promise.withResolvers<boolean>()
      platform.queries.push(query)
      return query.promise
    },
    addEventListener: (_: string, listener: (value: boolean) => void) => {
      platform.motion.add(listener)
      return { remove: () => platform.motion.delete(listener) }
    },
  },
}))
afterEach(() => {
  platform.width = 390
})

test('reads live dimensions without installing observers and drops queued resizes from past connections', () => {
  const matches = matchMedia('(min-width: 500px)')
  expect(matches.matches).toBe(false)
  expect(platform.resize.size).toBe(0)
  const listener = vi.fn()
  for (let i = 0; i < 50; i++) {
    matches.addListener(listener)
    matches.addListener(listener)
    const old = [...platform.resize][0]
    platform.width = 700
    old()
    expect(matches.matches).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
    matches.removeListener(listener)
    expect(platform.resize.size).toBe(0)
    matches.addListener(listener)
    platform.width = 390
    old()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(matches.matches).toBe(false)
    matches.removeListener(listener)
    listener.mockClear()
  }
})

test('shares reduced-motion subscriptions across lists and discards detached events and queries', async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const allow = matchMedia('(prefers-reduced-motion: no-preference)')
  expect(platform.motion.size).toBe(0)
  const listener = vi.fn()
  for (let i = 0; i < 50; i++) {
    reduce.addListener(listener)
    allow.addListener(listener)
    expect(platform.motion.size).toBe(1)
    const old = [...platform.motion][0]
    const initial = platform.queries.at(-1)!
    old(true)
    expect(reduce.matches).toBe(true)
    expect(allow.matches).toBe(false)
    reduce.removeListener(listener)
    listener.mockClear()
    old(false)
    expect(listener).toHaveBeenCalledOnce()
    allow.removeListener(listener)
    expect(platform.motion.size).toBe(0)
    reduce.addListener(listener)
    const refresh = platform.queries.at(-1)!
    listener.mockClear()
    old(true)
    initial.resolve(true)
    await initial.promise
    expect(listener).not.toHaveBeenCalled()
    expect(reduce.matches).toBe(false)
    refresh.resolve(true)
    await refresh.promise
    expect(reduce.matches).toBe(true)
    reduce.removeListener(listener)
    expect(platform.motion.size).toBe(0)
  }
})

test('standalone reduced-motion reads share a single refresh without retaining an observer', async () => {
  const query = matchMedia('(prefers-reduced-motion: reduce)')
  const firstRead = platform.queries.length
  const previous = query.matches
  for (let i = 0; i < 50; i++) expect(query.matches).toBe(previous)
  expect(platform.queries).toHaveLength(firstRead + 1)
  expect(platform.motion.size).toBe(0)
  const initial = platform.queries.at(-1)!
  initial.resolve(!previous)
  await initial.promise
  expect(query.matches).toBe(!previous)
  const stale = platform.queries.at(-1)!
  const listener = vi.fn()
  query.addListener(listener)
  const live = platform.queries.at(-1)!
  live.resolve(!previous)
  await live.promise
  stale.resolve(previous)
  await stale.promise
  expect(query.matches).toBe(!previous)
  query.removeListener(listener)
  expect(platform.motion.size).toBe(0)
})

test('hidden React consumers read the confirmed preference without starting a platform request', async () => {
  createThestralUI(getDefaultThestralUIConfig('native'))
  setupMatchMedia(matchMedia)
  function Preference({ label }: { label: string }) {
    return label + String(useReducedMotion())
  }
  const route = (visible: boolean, label: string) => (
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <Preference label={label} />
    </Activity>
  )
  const firstRead = platform.queries.length
  let tree!: Renderer.ReactTestRenderer
  await act(async () => {
    tree = Renderer.create(route(false, 'Venue'))
  })
  try {
    expect(platform.queries).toHaveLength(firstRead)
    await act(async () => tree.update(route(true, 'Venue')))
    expect(platform.motion.size).toBe(1)
    expect(platform.queries).toHaveLength(firstRead + 1)
    await act(async () => tree.update(route(false, 'Venue')))
    await act(async () => tree.update(route(false, 'Hours')))
    expect(platform.motion.size).toBe(0)
    expect(platform.queries).toHaveLength(firstRead + 1)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('configured queries stay current without constructing new query lists on resize', () => {
  const make = vi.fn((str: string) => matchMedia(str))
  const config = createThestralUI({
    ...getDefaultThestralUIConfig(),
    media: { wide: { minWidth: 500 } },
  })
  setupMatchMedia(make)
  configureMedia(config)
  expect(getMedia().wide).toBe(false)
  const active = platform.resize.size
  expect(active).toBeGreaterThan(0)
  make.mockClear()
  for (let i = 0; i < 50; i++) {
    platform.width = i % 2 ? 390 : 700
    for (const notify of platform.resize) notify()
    expect(getMedia().wide).toBe(platform.width >= 500)
  }
  expect(make).not.toHaveBeenCalled()
  expect(platform.resize.size).toBe(active)
  configureMedia(config)
  expect(platform.resize.size).toBe(active)
})
