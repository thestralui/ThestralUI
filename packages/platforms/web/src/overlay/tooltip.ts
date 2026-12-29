import { DocumentMarker } from '../rendering/document-marker'

export function observeTooltipScroll(
  trigger: HTMLButtonElement | null,
  close: () => void
) {
  const owner = trigger?.ownerDocument ?? DocumentMarker.owner()
  owner?.addEventListener('scroll', close, true)
  return () => owner?.removeEventListener('scroll', close, true)
}
