import { isClient } from './webEnvironment'
import { measureViewport, viewport } from './viewport'
import type {
  WindowSize,
  WindowSizeListener,
} from '../../../../contracts/src/environment/viewport'

export function getWindowSize(): WindowSize {
  return measureViewport(viewport(window)).window
}

export function subscribe(cb: WindowSizeListener): () => void {
  if (!isClient || typeof window === 'undefined' || !window.addEventListener)
    return () => {}
  const state = viewport(window)
  let lastUpdate = Date.now()
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = process.env.THESTRALUI_USE_WINDOW_DIMENSIONS_MAX_UPDATE_MS
  const updateMaxMs = limit ? +limit : 100

  function flush() {
    lastUpdate = Date.now()
    cb(measureViewport(state).window)
  }

  const dispose = state.subscribe(() => {
    clearTimeout(timer)
    const elapsed = Date.now() - lastUpdate
    if (elapsed < updateMaxMs) timer = setTimeout(flush, updateMaxMs - elapsed)
    else flush()
  })
  return () => {
    clearTimeout(timer)
    dispose()
  }
}
