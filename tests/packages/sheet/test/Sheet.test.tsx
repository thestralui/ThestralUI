import { styled } from 'thestralui/styling'
import { describe, expect, test } from 'vitest'
import { KeyboardAvoidingView } from '@thestralui/ui/components/overlays/sheet/keyboard'
import { KeyboardAvoidingView as WebKeyboardContainer } from '@thestralui/ui/components/overlays/sheet/keyboard-avoiding-view'
import {
  hasSystemPresentation,
  SystemPresentation,
} from '@thestralui/ui/components/overlays/presentation/system-presentation'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/sheet.parts'
import { isSheetOverlayComponent } from '@thestralui/ui/components/overlays/sheet/sheet-implementation-custom'

describe('Sheet public behavior parts', () => {
  test('keeps the callable root and direct part aliases', () => {
    expect(Sheet.Root).toBe(Sheet)
    expect(Sheet.Controlled).toBe(Sheet.Root)
    expect(Sheet.Container.staticConfig).toBeDefined()
    expect(Sheet.Background.staticConfig).toBeDefined()
    expect(Sheet.Overlay.staticConfig).toBeDefined()
    expect(Sheet.Handle.staticConfig).toBeDefined()
    expect(Sheet.ScrollView.staticConfig).toBeDefined()
  })

  test('recognizes named styled overlays through their ancestry', () => {
    const NamedOverlay = styled(Sheet.Overlay, {
      displayName: 'NamedSheetOverlay',
      backgroundColor: 'shadow-color',
    })
    const NestedNamedOverlay = styled(NamedOverlay, {
      displayName: 'NestedNamedSheetOverlay',
    })
    const OrdinaryPart = styled(Sheet.Container, {
      displayName: 'OrdinarySheetPart',
    })
    const UntypedOptIn = Object.assign(() => null, { isSheetOverlay: true })

    expect(isSheetOverlayComponent(Sheet.Overlay)).toBe(true)
    expect(isSheetOverlayComponent(NamedOverlay)).toBe(true)
    expect(isSheetOverlayComponent(NestedNamedOverlay)).toBe(true)
    expect(isSheetOverlayComponent(OrdinaryPart)).toBe(false)
    expect(isSheetOverlayComponent(UntypedOptIn)).toBe(false)
  })
})

test('web provides a keyboard container and declines system presentation', () => {
  expect(KeyboardAvoidingView).toBe(WebKeyboardContainer)
  expect(hasSystemPresentation('Sheet')).toBe(false)
  expect(hasSystemPresentation('Popover')).toBe(false)
  expect(
    SystemPresentation({
      kind: 'sheet',
      open: true,
      onOpenChange() {},
      children: 'Content',
    })
  ).toBeNull()
})
