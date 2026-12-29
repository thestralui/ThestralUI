type PointerHost = Pick<
  HTMLDivElement,
  'getBoundingClientRect' | 'setPointerCapture' | 'hasPointerCapture'
>

export function pointerBounds(target: PointerHost) {
  return target.getBoundingClientRect()
}
export function captureDrag(target: PointerHost, id: number, start: boolean) {
  if (!start && !target.hasPointerCapture(id)) return false
  target.setPointerCapture(id)
  return true
}
