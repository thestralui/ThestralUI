import { Adapt, AdaptParent, AdaptPortalContents } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI } from '@thestralui/core'
import { getPortal } from '@thestralui/native'
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
createThestralUI(getDefaultThestralUIConfig('native'))

test('native teleport moves the same mounted editor within its source provider', async () => {
  const Local = createContext('outer')
  const mount = vi.fn()
  function Editor() {
    useEffect(() => {
      mount()
    }, [])
    return <>{useContext(Local)}</>
  }
  const scene = (when: boolean) => (
    <AdaptParent scope="edit" open>
      <Adapt when={when}>
        <Adapt.Contents />
      </Adapt>
      <Local value="local">
        <AdaptPortalContents>
          <Editor />
        </AdaptPortalContents>
      </Local>
    </AdaptParent>
  )
  const previous = getPortal().state
  vi.stubGlobal('__thestralui_teleport', {
    Portal: ({ children }: { children: ReactNode }) => children,
    PortalHost: () => null,
  })
  getPortal().set({ enabled: true, type: 'teleport' })
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(scene(false))
    })
    await act(async () => tree.update(scene(true)))
    expect(mount).toHaveBeenCalledOnce()
    expect(tree.toJSON()).toBe('local')
  } finally {
    await act(async () => tree?.unmount())
    getPortal().set(previous)
    vi.unstubAllGlobals()
  }
})
