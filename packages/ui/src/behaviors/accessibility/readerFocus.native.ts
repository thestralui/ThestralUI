import { getNativeCapabilities } from '../../runtime/ports/control-mode'
import { requestReaderFocus as focusReader } from '../../runtime/ports/reader-focus'
import {
  AccessibilityInfo,
  findNodeHandle,
  type ViewInstance,
} from '../../styling/ports/native-host'

// Expo refs expose imperative methods on the wrapper. Fabric accepts only
// the wrapped host. A null host means the wrapper has already detached.
export function readerTarget(target: unknown) {
  if (!target || typeof target !== 'object') return
  const node = target as ViewInstance & { getNativeRef?(): ViewInstance | null }
  return node.getNativeRef ? node.getNativeRef() : node
}

export function requestReaderFocus(target: unknown) {
  const node = readerTarget(target)
  if (!node || ('isConnected' in node && !node.isConnected)) return
  const { modules, platform } = getNativeCapabilities()
  // The GlassButton host is a container. Only its UIKit child is accessible.
  const button = target as { focusButtonForVoiceOver?(): Promise<void> }
  if (platform === 'ios' && typeof button.focusButtonForVoiceOver === 'function') {
    // The native view may detach while the command is queued.
    void button.focusButtonForVoiceOver().catch(() => {})
    return
  }
  focusReader(
    node,
    platform === 'android' ? modules.ThestralMaterial : undefined,
    findNodeHandle,
    (host, event) => AccessibilityInfo?.sendAccessibilityEvent?.(host, event)
  )
}
