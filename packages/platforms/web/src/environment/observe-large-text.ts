import { getStyleNonce } from '@thestralui/web/server/node/request-store'
import { wrapStyleRules } from '../styling/style-output'

export const initialLargeText = (_accessibilityTextScale: number) => false

export function observeLargeText(
  publish: (large: boolean) => void,
  accessibilityTextScale: number
) {
  const root = document.documentElement
  let sheet: HTMLStyleElement | undefined
  if (process.env.THESTRALUI_RUNTIME !== 'island') {
    // The compiled island stylesheet carries this same default.
    sheet = document.createElement('style')
    sheet.nonce = getStyleNonce()
    sheet.textContent = wrapStyleRules(
      '@scope ([data-ax-reflow]) { :where(.is_Text) { white-space: break-spaces; } }'
    )
    document.head.append(sheet)
  }
  const update = () => {
    const style = getComputedStyle(root)
    const zoom = (parseFloat(style.zoom) || 1) / (style.zoom?.endsWith('%') ? 100 : 1)
    const large = (parseFloat(style.fontSize) || 16) * zoom > 16 * accessibilityTextScale
    root.toggleAttribute('data-ax-reflow', large)
    publish(large)
  }

  // The rem probe also catches stylesheet and font preference changes while
  // the viewport and root element keep the same width.
  const probe = document.createElement('span')
  probe.style.cssText = 'position:fixed;visibility:hidden;width:1rem;height:0'
  document.body.append(probe)
  const sizes = window.ResizeObserver && new ResizeObserver(update)
  sizes?.observe(probe)
  sizes?.observe(root)
  const attributes = new MutationObserver(update)
  attributes.observe(root, { attributes: true, attributeFilter: ['class', 'style'] })
  // Read after the mounting commit has installed the app stylesheets.
  queueMicrotask(() => probe.isConnected && update())
  return () => {
    sizes?.disconnect()
    attributes.disconnect()
    probe.remove()
    sheet?.remove()
    root.removeAttribute('data-ax-reflow')
  }
}
