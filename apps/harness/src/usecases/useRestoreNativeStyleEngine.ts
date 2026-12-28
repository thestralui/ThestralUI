import { getNativeStyleEngine, setNativeStyleEngine } from '@thestralui/core'
import { useLayoutEffect } from 'react'

// Capture the app's engine before a diagnostic screen installs its probe.
export function useRestoreNativeStyleEngine() {
  useLayoutEffect(() => {
    const previousEngine = getNativeStyleEngine()
    return () => setNativeStyleEngine(previousEngine)
  }, [])
}
