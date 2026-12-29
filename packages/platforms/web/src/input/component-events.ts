import { getBrowserWindow } from '../environment/browserMedia'

export function subscribeInput(
  release: (event: Event) => void,
  interaction: (type: string) => void
) {
  const win = getBrowserWindow()
  if (!win) return
  const page = win.document
  const track = (event: Event) => interaction(event.type)
  const releases = ['mouseup', 'touchend', 'touchcancel', 'blur']
  const inputs = ['keydown', 'mousedown', 'mousemove', 'touchstart']
  for (const type of releases) win.addEventListener(type, release)
  for (const type of inputs) page.addEventListener(type, track)
  return () => {
    for (const type of releases) win.removeEventListener(type, release)
    for (const type of inputs) page.removeEventListener(type, track)
  }
}
