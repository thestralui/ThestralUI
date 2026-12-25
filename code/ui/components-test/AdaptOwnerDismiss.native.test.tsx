import { createRef, useImperativeHandle } from 'react'
import { Adapt } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Popover } from '@thestralui/popover'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { useSheetOpenState } from '../sheet/src/useSheetOpenState'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test.each(['dialog', 'popover'])(
  'an adapted %s can refuse an interactive dismissal',
  async (kind) => {
    const onOpenChange = vi.fn()
    const sheet = createRef<ReturnType<typeof useSheetOpenState>>()
    function Target() {
      const current = useSheetOpenState({})
      useImperativeHandle(sheet, () => current, [current])
      return null
    }
    const adapt = (
      <Adapt when>
        <Target />
      </Adapt>
    )
    const owner =
      kind === 'dialog' ? (
        <Dialog open cancelable={false} onOpenChange={onOpenChange}>
          {adapt}
        </Dialog>
      ) : (
        <Popover open disableDismissable onOpenChange={onOpenChange}>
          {adapt}
        </Popover>
      )
    let tree!: ReactTestRenderer
    try {
      await act(async () => {
        tree = create(<ThestralUIProvider config={config}>{owner}</ThestralUIProvider>)
      })
      expect(sheet.current!.open).toBe(true)
      await act(async () => sheet.current!.setOpen(false))
      expect(onOpenChange).not.toHaveBeenCalled()
      expect(sheet.current!.open).toBe(true)
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
