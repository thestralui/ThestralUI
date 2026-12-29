import { getBrowserWindow } from '../environment/browserMedia'

type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>
type TreeNode = ReturnType<React.ComponentRef<'div'>['getRootNode']>

export function sizeSelectList(list: Host, width: number) {
  // The list overhangs the trigger by 4px per side, within the viewport.
  list.style.minWidth = `min(100%, ${width + 8}px)`
}

export function arrowHeight(arrow: Host | null) {
  return arrow?.offsetHeight ?? 0
}

export function selectOverflow(list: Host) {
  return {
    above: list.scrollTop,
    below: list.scrollHeight - list.clientHeight - list.scrollTop,
  }
}

export function observeSelectPosition(reference: unknown, update: () => void) {
  const trigger = reference as Host | null
  const doc = trigger?.ownerDocument ?? getBrowserWindow()!.document
  const win = doc.defaultView
  function onScroll(event: Event) {
    if (
      event.target !== doc &&
      trigger &&
      (event.target as TreeNode)?.contains?.(trigger)
    )
      update()
  }
  update()
  win?.addEventListener('resize', update)
  doc.addEventListener('scroll', onScroll, true)
  return () => {
    win?.removeEventListener('resize', update)
    doc.removeEventListener('scroll', onScroll, true)
  }
}

export function revealSelectOption(host: Host | null | undefined) {
  host?.scrollIntoView({ block: 'nearest' })
}

export function clearSelectHeight(host: Host) {
  host.style.removeProperty('max-height')
}

export function optionLayout(node: Host) {
  return {
    width: Math.round(node.offsetWidth),
    height: Math.round(node.offsetHeight),
    x: Math.round(node.offsetLeft),
    y: Math.round(node.offsetTop),
  }
}

export function observeSelectArrows(
  owner: Host,
  button: Host,
  update: () => void,
  release: () => void,
  getOverflowAncestors: (element: Host) => React.SyntheticEvent['target'][]
) {
  const view = owner.ownerDocument.defaultView!
  const size = view.ResizeObserver && new view.ResizeObserver(update)
  size?.observe(button)
  size?.observe(owner)
  const events = new view.AbortController()
  for (const ancestor of new Set([
    ...getOverflowAncestors(owner),
    ...getOverflowAncestors(button),
  ])) {
    ancestor.addEventListener('scroll', update, { passive: true, signal: events.signal })
    ancestor.addEventListener('resize', update, { signal: events.signal })
  }
  update()
  return () => {
    release()
    size?.disconnect()
    events.abort()
  }
}

export function selectListWidth(host: Host | null | undefined) {
  return host?.offsetWidth ?? 0
}

export function scrollSelectList(
  element: Host,
  pixelsToScroll: number,
  scrollUp: boolean
) {
  const remainingPixels = scrollUp
    ? element.scrollTop
    : element.scrollHeight - element.clientHeight - element.scrollTop
  const distance = Math.min(pixelsToScroll, remainingPixels)

  // the viewport's own scroll handler flips the arrows
  element.scrollTop += scrollUp ? -distance : distance
  return remainingPixels > pixelsToScroll
}
