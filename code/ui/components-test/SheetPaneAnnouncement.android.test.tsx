import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return { ...native, Platform: { ...native.Platform, OS: 'android' } }
})

test('only a Material renderer that names its pane owns the title announcement', async () => {
  const material = await import('../sheet/src/materialSheet.native')
  const { hasNativeSheetPaneTitle, setupNativeSheet } =
    await import('../sheet/src/nativeSheet.native')
  const host = vi.spyOn(material, 'getMaterialSheet')
  host.mockReturnValue(undefined)
  try {
    expect(hasNativeSheetPaneTitle()).toBe(false)
    host.mockReturnValue(({ children }) => <>{children}</>)
    expect(hasNativeSheetPaneTitle()).toBe(false)
    const available = vi
      .spyOn(material, 'hasMaterialSheetPaneTitle')
      .mockReturnValue(true)
    try {
      expect(hasNativeSheetPaneTitle()).toBe(true)
      expect(hasNativeSheetPaneTitle({ snapPoints: [100, 60] })).toBe(true)
      expect(hasNativeSheetPaneTitle({ position: 0 })).toBe(false)
      expect(hasNativeSheetPaneTitle({ disableDrag: true })).toBe(false)
      setupNativeSheet('android', ({ children }) => <>{children}</>)
      expect(hasNativeSheetPaneTitle()).toBe(false)
    } finally {
      available.mockRestore()
    }
  } finally {
    host.mockRestore()
  }
})
