type Sample = { k: string; [key: string]: unknown }
type Session = { record: (sample: Sample) => void; close: () => void }
let session: Session | undefined
let sequence = 0
const px = (value: number | undefined) => (value === undefined ? NaN : Math.round(value))

function geometry() {
  const locate = (part: string) =>
    document.querySelector<HTMLElement>(
      `[data-testid="sheet-web-kb-${part}"], [data-testid="sheet-web-kb-af-${part}"]`
    )
  const frame = locate('frame')
  if (!frame) return
  const box = frame.getBoundingClientRect()
  const scroller = locate('scrollview')
  const post = locate('post')?.getBoundingClientRect()
  const active = document.activeElement
  const input =
    active?.matches('input,textarea') && frame.contains(active)
      ? active.getBoundingClientRect()
      : undefined
  const height = px(window.innerHeight)
  const vv = px(window.visualViewport?.height ?? height)
  return {
    k: 'pos',
    fT: px(box.top),
    fB: px(box.bottom),
    fH: px(box.height),
    sT: px(scroller?.scrollTop),
    sH: px(scroller?.clientHeight),
    sC: px(scroller?.scrollHeight),
    iT: px(input?.top),
    iB: px(input?.bottom),
    pT: px(post?.top),
    pB: px(post?.bottom),
    vv,
    vo: px(window.visualViewport?.offsetTop ?? 0),
    in: height,
    kb: Math.max(0, height - vv),
    ae: active?.tagName ?? '',
    de: document.documentElement.clientHeight,
  }
}

export function reportSheetLayout(
  who: 'frame' | 'scroll',
  event: {
    nativeEvent?: { layout?: { x: number; y: number; width: number; height: number } }
  }
) {
  const layout = event.nativeEvent?.layout
  if (layout)
    session?.record({
      k: 'layout',
      who,
      x: px(layout.x),
      y: px(layout.y),
      w: px(layout.width),
      h: px(layout.height),
    })
}

export function stopSheetTracker() {
  session?.close()
  session = undefined
}
export function startSheetTracker() {
  if (typeof window === 'undefined' || session) return
  const collector =
    new URLSearchParams(window.location.search).get('collector') ??
    'http://localhost:7980'
  const endpoint = collector + '/collect'
  const events = new AbortController()
  const buffer: Sample[] = []
  let last = ''
  let frame = 0
  const record = (sample: Sample) =>
    buffer.push({ ...sample, seq: sequence++, t: px(performance.now()) })
  const observe = () => {
    const next = geometry()
    if (!next) return
    const signature = JSON.stringify([
      next.fT,
      next.fB,
      next.fH,
      next.sT,
      next.iB,
      next.pB,
      next.vv,
    ])
    if (signature !== last) {
      last = signature
      record(next)
    }
  }
  const flush = (beacon = false) => {
    if (!buffer.length) return
    const body = JSON.stringify(buffer.splice(0))
    try {
      if (
        beacon &&
        navigator.sendBeacon?.(endpoint, new Blob([body], { type: 'text/plain' }))
      )
        return
      void fetch(endpoint, { method: 'POST', body, keepalive: true }).catch(() => {})
    } catch {
      // The page may lose its network context during dismissal.
    }
  }
  const sampleFrame = () => {
    observe()
    frame = requestAnimationFrame(sampleFrame)
  }
  const mark = (m: string) => record({ k: 'mark', m })
  const host = window as Window & { __mark?: (m: string) => void }
  const previousMark = host.__mark
  host.__mark = mark
  const options = { capture: true, passive: true, signal: events.signal }
  for (const phase of ['start', 'move', 'end'] as const) {
    document.addEventListener(
      `touch${phase}`,
      (event) => {
        const contact = event.changedTouches[0] ?? event.touches[0]
        const x = px(contact?.clientX),
          y = px(contact?.clientY)
        const target = contact
          ? document.elementFromPoint(x, y)?.closest('[data-testid]')
          : null
        record({
          k: 'touch',
          e: phase,
          x,
          y,
          tg: target?.getAttribute('data-testid') ?? '',
        })
        observe()
      },
      options
    )
  }
  for (const phase of ['in', 'out'] as const) {
    document.addEventListener(
      `focus${phase}`,
      (event) =>
        record({
          k: 'focus',
          e: phase,
          tg:
            event.target instanceof Element
              ? (event.target.getAttribute('data-testid') ?? '')
              : '',
        }),
      options
    )
  }
  window.visualViewport?.addEventListener('resize', observe, options)
  window.addEventListener('pagehide', () => flush(true), options)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) flush(true)
    },
    options
  )
  const batches = window.setInterval(flush, 100)
  frame = requestAnimationFrame(sampleFrame)
  session = {
    record,
    close: () => {
      events.abort()
      cancelAnimationFrame(frame)
      window.clearInterval(batches)
      if (host.__mark === mark) {
        if (previousMark) host.__mark = previousMark
        else delete host.__mark
      }
      flush(true)
    },
  }
  mark('tracker-start')
  return stopSheetTracker
}
