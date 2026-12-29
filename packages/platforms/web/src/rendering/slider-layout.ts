type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>

const activeSliderMeasureListeners = new Set<() => void>()
let activeSliderMeasureInterval: ReturnType<typeof setInterval> | undefined

// run an interval on web as using translate can move things at any moment
// without triggering layout or intersection observers
function addActiveSliderMeasureListener(listener: () => void) {
  activeSliderMeasureListeners.add(listener)
  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    activeSliderMeasureInterval === undefined &&
    !process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
  ) {
    activeSliderMeasureInterval = setInterval(() => {
      activeSliderMeasureListeners.forEach((cb) => cb())
    }, 1000)
  }
}

function removeActiveSliderMeasureListener(listener: () => void) {
  activeSliderMeasureListeners.delete(listener)
  if (!activeSliderMeasureListeners.size && activeSliderMeasureInterval !== undefined) {
    clearInterval(activeSliderMeasureInterval)
    activeSliderMeasureInterval = undefined
  }
}

export function observeSlider(host: unknown, measureLayout: () => void) {
  const node = host as HTMLDivElement | null
  const view = node?.ownerDocument?.defaultView
  if (!node || !view) return

  let measureTm: ReturnType<typeof setTimeout> | undefined
  const debouncedMeasure = () => {
    clearTimeout(measureTm)
    measureTm = setTimeout(measureLayout, 200)
  }

  const io =
    typeof view.IntersectionObserver === 'undefined'
      ? null
      : new view.IntersectionObserver(
          (entries) => {
            debouncedMeasure()
            if (entries?.[0].isIntersecting) {
              addActiveSliderMeasureListener(debouncedMeasure)
            } else {
              removeActiveSliderMeasureListener(debouncedMeasure)
            }
          },
          {
            root: null,
            rootMargin: '0px',
            threshold: [0, 0.5, 1.0],
          }
        )

  io?.observe(node)
  view.addEventListener('resize', debouncedMeasure)

  return () => {
    clearTimeout(measureTm)
    view.removeEventListener('resize', debouncedMeasure)
    removeActiveSliderMeasureListener(debouncedMeasure)
    io?.disconnect()
  }
}

export function preventRailScroll(host: unknown, touchAction: string) {
  const rail = host as Host | null
  if (!rail || !('getAttribute' in rail)) return
  // Prefer axis-specific panning and pinch zoom in the rail's own window.
  // Older hosts without touch-action need a non-passive drag fallback.
  const css = rail.ownerDocument.defaultView?.CSS
  if (css?.supports?.('touch-action', touchAction)) return
  const preventScroll = (event: TouchEvent) => {
    // The inner responder handles tracks and thumbs. Let those touches
    // bubble without cancelling the browser's scroll or focus behavior.
    if (event.target !== rail || event.touches?.length > 1) return
    event.preventDefault()
  }
  rail.addEventListener('touchstart', preventScroll, { passive: false })
  return () => rail.removeEventListener('touchstart', preventScroll)
}

export function focusLeftRail(node: unknown) {
  const host = node as Host | null
  if (!host || !('getAttribute' in host)) return false
  const { activeElement, body } = host.ownerDocument
  return activeElement && activeElement !== body && !host.contains(activeElement)
}

export function notifySliderInput(input: HTMLInputElement) {
  const view = input.ownerDocument.defaultView!
  input.dispatchEvent(new view.Event('input', { bubbles: true }))
  input.dispatchEvent(new view.Event('change', { bubbles: true }))
}
