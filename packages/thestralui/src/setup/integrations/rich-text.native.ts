import { createElement, useMemo } from 'react'
import type { ShortcutFrameProps } from '@thestralui/contracts/input/rich-text'
import { missingRegistration, snapshotControls } from '@thestralui/expo-modules/registry'
import { optionalNativeView } from '@thestralui/ui/runtime/ports/optional-view'
import { controlRuntime } from '../constants/controlCapabilities'

export function EditorFrame({
  children,
  editable,
  onShortcut,
  style,
}: ShortcutFrameProps) {
  const runtime = controlRuntime()
  const Frame = useMemo(() => {
    const module = 'ThestralRichText'
    const { platform, version } = runtime.capabilities
    const { modules } = snapshotControls([module], platform, version, runtime.registry)
    const missing = missingRegistration(
      modules,
      { module, view: 'RichTextView' },
      runtime.viewExists
    )
    const component =
      !missing &&
      optionalNativeView<Omit<ShortcutFrameProps, 'editor' | 'parse' | 'children'>>(
        modules[module],
        module
      )
    if (!component)
      throw new Error(
        'RichTextEditor needs the ThestralRichText paste guard. Rebuild the app with the current ThestralUI native module.'
      )
    return component
  }, [runtime])
  return createElement(Frame, { editable, onShortcut, style }, children)
}
