import { hasDocument, perDocument, writeThemeOverride } from './browserStyles'
import { registerLiveRules, wrapStyleRules } from './style-output'
import { getStyleNonce } from '@thestralui/web/server/node/request-store'

// A live palette edit can generate a new rule every frame. Scope its CSS to
// the lifetime of the mounted consumers instead of the permanent atomic cache.
const overrides = perDocument(
  () => new Map<string, { style: HTMLStyleElement; users: number; release: () => void }>()
)
export function retainOverride({
  identifier,
  rules,
}: {
  identifier: string
  rules: string[]
}) {
  const mounted = overrides()
  let entry = mounted.get(identifier)
  if (!entry) {
    const style = writeThemeOverride(wrapStyleRules(rules.join('\n')), getStyleNonce())
    if (!style) return
    entry = { style, users: 0, release: registerLiveRules(identifier, rules) }
    mounted.set(identifier, entry)
  }
  entry.users++
  return () => {
    if (--entry.users) return
    entry.release()
    entry.style.remove()
    mounted.delete(identifier)
  }
}

// React retains a managed stylesheet after its provider unmounts. Reuse the
// initial resource for that configuration instead of appending another copy
// of every rule collected while the previous root was rendering.
const initialSheets = perDocument(() => new WeakMap<object, string>())

export function initialStyles(config: { getCSS(): string }, nonce = getStyleNonce()) {
  if (!hasDocument() || nonce) return config.getCSS()
  const browserSheets = initialSheets()
  let css = browserSheets.get(config)
  if (css === undefined) {
    css = config.getCSS()
    browserSheets.set(config, css)
  }
  return css
}
