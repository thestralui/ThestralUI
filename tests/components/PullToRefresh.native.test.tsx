import './configure'
import { usePullToRefresh } from 'thestralui/glass/native'
import Renderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  RefreshControl: 'RefreshControl',
}))

test('a failed refresh reports only to the app, clears the busy state and allows retry', async () => {
  const failure = new Error('private reload detail')
  let reject!: (error: Error) => void
  const pending = new Promise<void>((_, fail) => {
    reject = fail
  })
  const reload = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(undefined)
  const onRefreshError = vi.fn()
  function Screen() {
    return usePullToRefresh(reload, onRefreshError)
  }

  let tree!: Renderer.ReactTestRenderer
  await act(async () => {
    tree = Renderer.create(<Screen />)
  })
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('NODE_ENV', 'production')
  try {
    const control = (refreshing: boolean) => tree.root.findByProps({ refreshing })
    let request!: Promise<void>
    await act(async () => {
      request = control(false).props.onRefresh()
    })
    await act(async () => {
      await control(true).props.onRefresh()
    })
    expect(reload).toHaveBeenCalledOnce()
    await act(async () => {
      reject(failure)
      await request
    })
    expect(report).not.toHaveBeenCalled()
    expect(onRefreshError).toHaveBeenCalledExactlyOnceWith(failure)
    await act(async () => {
      await control(false).props.onRefresh()
    })
    expect(reload).toHaveBeenCalledTimes(2)
    expect(onRefreshError).toHaveBeenCalledOnce()
    expect(control(false)).toBeDefined()
  } finally {
    vi.unstubAllEnvs()
    report.mockRestore()
    await act(async () => tree.unmount())
  }
})
