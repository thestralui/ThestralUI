import type { StyleObject } from '../../../../core/src/style/to-css/types'
import { getRequestTags, getStyleNonce } from './node/request-store'
import { wrapStyleRules } from '../styling/style-output'

export function getStyleTags(styles: StyleObject[]) {
  if (
    process.env.THESTRALUI_RUNTIME === 'island' ||
    process.env.THESTRALUI_TARGET === 'native' ||
    !styles.length
  )
    return

  const cache = getRequestTags()
  const nonce = getStyleNonce()
  return <>{styles.map((style) => getCachedStyleTag(style, cache, nonce))}</>
}

function getCachedStyleTag(
  [, , identifier, , rules]: StyleObject,
  cache: ReturnType<typeof getRequestTags>,
  nonce: string
) {
  const text = rules.join('\n')
  let entry = cache?.get(identifier)
  if (!entry || entry.text !== text) {
    entry = { text, css: wrapStyleRules(text) }
    cache?.set(identifier, entry)
  }
  // React-managed resources omit a nonce unless the renderer supplies it.
  return (
    <style
      key={identifier}
      {...(nonce ? { nonce } : { href: `t_${identifier}`, precedence: 'default' })}
      suppressHydrationWarning
    >
      {entry.css}
    </style>
  )
}
