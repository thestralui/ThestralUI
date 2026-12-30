import { createRef, useImperativeHandle } from 'react'
import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { test, expect, vi } from 'vitest'
import { useSheetOpenState } from '@thestralui/ui/components/overlays/sheet/use-sheet-open-state'
const config = createThestralUI(getDefaultThestralUIConfig('native'))

function adaptedSheet() {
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
  return { sheet, adapt }
}

test.each(['dialog', 'popover'])(
  'an adapted %s can refuse an interactive dismissal',
  async (kind) => {
    const onOpenChange = vi.fn()
    const { sheet, adapt } = adaptedSheet()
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

test('an adapted popover reports a sheet dismissal as a press', async () => {
  const onOpenChange = vi.fn()
  const { sheet, adapt } = adaptedSheet()
  let tree!: ReactTestRenderer
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config}>
          <Popover open onOpenChange={onOpenChange}>
            {adapt}
          </Popover>
        </ThestralUIProvider>
      )
    })
    await act(async () => sheet.current!.setOpen(false))
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, 'press')
  } finally {
    await act(async () => tree?.unmount())
  }
})
