import { getBrowserWindow } from '../environment/browserMedia'

type BrowserEvents = WindowEventMap & DocumentEventMap & HTMLElementEventMap

// Keep capture flags, owner documents and listener identities paired on cleanup.
export function listenForEvents(
  change: (
    listen: <K extends string>(
      target: EventTarget | null | undefined,
      type: K,
      listener: (event: K extends keyof BrowserEvents ? BrowserEvents[K] : Event) => void,
      capture?: boolean
    ) => void
  ) => void
) {
  const apply = (method: 'addEventListener' | 'removeEventListener') =>
    change((target, type, listener, ...options) =>
      target?.[method](type, listener as EventListener, ...options)
    )
  apply('addEventListener')
  return () => apply('removeEventListener')
}

export function subscribeInput(
  release: (event: Event) => void,
  interaction: (type: string) => void
) {
  const win = getBrowserWindow()
  if (!win) return
  const page = win.document
  const track = (event: Event) => interaction(event.type)
  return listenForEvents((listen) => {
    for (const type of ['mouseup', 'touchend', 'touchcancel', 'blur'])
      listen(win, type, release)
    for (const type of ['keydown', 'mousedown', 'mousemove', 'touchstart'])
      listen(page, type, track)
  })
}
