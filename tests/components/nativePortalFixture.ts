import Module from 'node:module'
import type { ReactNode } from 'react'
import { onTestFinished, vi } from 'vitest'
import { getRuntime } from '@thestralui/ui/runtime/runtime'
import { setupTeleport } from 'thestralui/native'

// Exercise the real peer adapter, including host sizing and provider selection.
export function installTestPortal(components: { Portal: unknown; PortalHost: unknown }) {
  const runtime = getRuntime()
  const previous = runtime.overlay
  runtime.overlay = { ...previous, portal: undefined }
  onTestFinished(() => {
    runtime.overlay = previous
  })
  const original = Module.prototype.require
  const hook = vi.spyOn(Module.prototype, 'require').mockImplementation(function (
    this: Module,
    id: string
  ) {
    return id === 'react-native-teleport'
      ? {
          ...components,
          PortalProvider: ({ children }: { children: ReactNode }) => children,
        }
      : original.call(this, id)
  })
  try {
    setupTeleport()
  } finally {
    hook.mockRestore()
  }
}
