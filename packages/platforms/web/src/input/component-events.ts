import { getBrowserWindow } from '../environment/browserMedia'

export function subscribeInput(
  release: (event: Event) => void,
  interaction: (type: string) => void
) {
  const win = getBrowserWindow()
  if (!win) return
  const page = win.document
  const track = (event: Event) => interaction(event.type)
  const listen = (method: 'addEventListener' | 'removeEventListener') => {
    for (const type of ['mouseup', 'touchend', 'touchcancel', 'blur'])
      win[method](type, release)
    for (const type of ['keydown', 'mousedown', 'mousemove', 'touchstart'])
      page[method](type, track)
  }
  listen('addEventListener')
  return () => listen('removeEventListener')
}
