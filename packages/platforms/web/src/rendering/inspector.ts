import type { BrowserWindow } from '../environment/browserMedia'

type InspectionTarget = HTMLSpanElement['parentElement']
type Options = boolean | { key?: string; delay?: number }
function connect(win: BrowserWindow, options: Options) {
  const { key = 'Alt', delay = 800 } = typeof options === 'object' ? options : {}
  const subscribers = new Set<(show: boolean) => void>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let visible = false
  const cancel = () => {
    clearTimeout(timer)
    win.removeEventListener('resize', cancel)
  }
  function show(next: boolean) {
    visible = next
    subscribers.forEach((notify) => notify(next))
  }
  const hide = () => {
    cancel()
    if (visible) show(false)
  }
  const down = (event: KeyboardEvent) => {
    clearTimeout(timer)
    if (event.defaultPrevented || event.metaKey || event.key !== key) return
    win.addEventListener('resize', cancel)
    timer = setTimeout(() => show(true), delay)
  }
  const up = (event: KeyboardEvent) => {
    if (!event.defaultPrevented) hide()
  }
  win.addEventListener('blur', hide)
  win.addEventListener('keydown', down)
  win.addEventListener('keyup', up)
  return (notify: (show: boolean) => void) => {
    subscribers.add(notify)
    if (visible) notify(true)
    return () => {
      subscribers.delete(notify)
      if (subscribers.size) return
      hide()
      win.removeEventListener('blur', hide)
      win.removeEventListener('keydown', down)
      win.removeEventListener('keyup', up)
      owners.delete(win)
    }
  }
}
const owners = new WeakMap<BrowserWindow, ReturnType<typeof connect>>()
export function inspectComponent(
  readHost: () => unknown,
  displayName: string | undefined,
  options: Options | undefined,
  caption: () => Promise<object>
) {
  if (!options) return
  const win = (readHost() as InspectionTarget)?.ownerDocument?.defaultView
  if (!win) return
  let subscribe = owners.get(win)
  if (!subscribe) owners.set(win, (subscribe = connect(win, options)))
  let overlay: HTMLSpanElement | null = null

  const remove = () => {
    if (overlay) {
      try {
        overlay.parentNode?.removeChild(overlay)
        overlay = null
      } catch {
        // may have unmounted
      }
    }
  }

  const debugVisualizerHandler = (show = false) => {
    const node = readHost() as InspectionTarget
    if (!node) return

    if (show) {
      if (overlay) return
      overlay = node.ownerDocument.createElement('span')
      overlay.style.inset = '0px'
      overlay.style.zIndex = '1000000'
      overlay.style.position = 'absolute'
      overlay.style.borderColor = 'red'
      overlay.style.borderWidth = '1px'
      overlay.style.borderStyle = 'dotted'

      const dataAt = node.getAttribute('data-at') || ''
      const dataIn = node.getAttribute('data-in') || ''

      const tooltip = node.ownerDocument.createElement('span')
      tooltip.style.position = 'absolute'
      tooltip.style.top = '0px'
      tooltip.style.left = '0px'
      tooltip.style.padding = '3px'
      tooltip.style.background = 'rgba(0,0,0,0.75)'
      tooltip.style.color = 'rgba(255,255,255,1)'
      tooltip.innerText = `${displayName || ''} ${dataAt} ${dataIn}`.trim()

      const currentOverlay = overlay
      void caption().then((style) => {
        if (overlay !== currentOverlay || readHost() !== node) return
        Object.assign(tooltip.style, style)
        currentOverlay.appendChild(tooltip)
        node.appendChild(currentOverlay)
      })
    } else {
      remove()
    }
  }

  const unsubscribe = subscribe(debugVisualizerHandler)
  return () => {
    unsubscribe()
    remove()
  }
}
export function inspectStyles(node: unknown) {
  const host = node as InspectionTarget
  function cssStyleDeclarationToObject(style: CSSStyleDeclaration) {
    const styleObject: Record<string, string> = {}
    for (let i = 0; i < style.length; i++) {
      let prop = style[i]
      styleObject[prop] = style.getPropertyValue(prop)
    }
    return styleObject
  }
  const computed = host
    ? cssStyleDeclarationToObject(host.ownerDocument.defaultView!.getComputedStyle(host))
    : {}
  console.groupCollapsed(`Rendered > (opacity: ${computed.opacity})`)
  console.warn(host)
  console.warn(computed)
  console.groupEnd()
}
