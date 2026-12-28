import { useEffect, useRef, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { ThestralUIProvider, View } from 'thestralui'
import config from '../thestralui.config'

function Samples() {
  return (
    <ThestralUIProvider config={config} defaultTheme="light" disableInjectCSS>
      <View
        data-testid="ssr-pill"
        width={120}
        height={40}
        borderRadius={1000}
        opacity={1}
        backgroundColor="rgb(255, 0, 0)"
        transition="quick"
      />
      <View
        data-testid="ssr-enter-pill"
        width={120}
        height={40}
        borderRadius={1000}
        opacity="1 enter:0"
        backgroundColor="rgb(0, 128, 0)"
        transition="500ms"
      />
    </ThestralUIProvider>
  )
}

export function MotionSSRHydrationCase() {
  const host = useRef<HTMLDivElement>(null)
  const [outcome, report] = useState('running')
  useEffect(() => {
    const container = host.current
    if (!container) return
    container.innerHTML = renderToString(<Samples />)
    const steady = container.querySelector('[data-testid="ssr-pill"]')
    const entering = container.querySelector('[data-testid="ssr-enter-pill"]')
    if (!steady || !entering) {
      report('Missing server-rendered sample')
      return
    }
    // Reanimated mounts an Animated.View in place of each server host. Check
    // both sides of that handoff, including the first frame of the new host.
    const trackReplacement = new URLSearchParams(location.search).has(
      'trackHostReplacement'
    )
    let replacement: Element | undefined
    let failure = '',
      mid = false,
      count = 0
    function inspect() {
      const liveSteady = trackReplacement
        ? container!.querySelector('[data-testid="ssr-pill"]')
        : steady
      const liveEntering = trackReplacement
        ? container!.querySelector('[data-testid="ssr-enter-pill"]')
        : entering
      if (!liveSteady || !liveEntering) {
        failure ||= `Missing host on frame ${count}`
        return -1
      }
      const rest = getComputedStyle(liveSteady),
        fade = getComputedStyle(liveEntering)
      if (
        rest.backgroundColor !== 'rgb(255, 0, 0)' ||
        rest.borderTopLeftRadius !== '1000px' ||
        rest.opacity !== '1'
      ) {
        failure ||= `Steady sample changed on frame ${count}`
      }
      if (
        fade.backgroundColor !== 'rgb(0, 128, 0)' ||
        fade.borderTopLeftRadius !== '1000px'
      ) {
        failure ||= `Entering sample lost its paint on frame ${count}`
      }
      const opacity = Number(fade.opacity)
      if (trackReplacement && liveEntering !== entering) {
        replacement ??= liveEntering
        if (liveEntering !== replacement || liveSteady === steady || opacity !== 1) {
          failure ||= `Unstable replacement host on frame ${count}`
        }
      }
      mid ||= opacity > 0.05 && opacity < 0.95
      count++
      return opacity
    }
    if (inspect() !== 0 || failure) {
      report(failure || 'Server entered at nonzero opacity')
      return
    }
    const root = hydrateRoot(container, <Samples />)
    const end = performance.now() + 1500
    let frame = 0
    function read() {
      const opacity = inspect()
      if (performance.now() < end) {
        frame = requestAnimationFrame(read)
        return
      }
      report(
        failure ||
          ((trackReplacement ? replacement !== undefined : mid) && opacity === 1
            ? `CLEAN (${count} frames)`
            : `Missing fade or final opacity (${opacity})`)
      )
    }
    frame = requestAnimationFrame(read)
    return () => {
      cancelAnimationFrame(frame)
      root.unmount()
    }
  }, [])
  return (
    <>
      <div ref={host} />
      <output data-testid="hydration-result">{outcome}</output>
    </>
  )
}
