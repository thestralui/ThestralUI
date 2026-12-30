import type { StyleObject } from '@thestralui/core/style/to-css/types'
import { getRequestTags, getStyleNonce } from '@thestralui/web/server/node/request-store'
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
  return (
    <>
      {styles.map(([, , identifier, , rules]) =>
        getCachedStyleTag(
          rules.join('\n'),
          // React-managed resources omit a nonce unless the renderer supplies it.
          {
            ...(nonce ? { nonce } : { href: `t_${identifier}`, precedence: 'default' }),
            suppressHydrationWarning: true,
          },
          identifier,
          cache
        )
      )}
    </>
  )
}

export function getCachedStyleTag(
  text: string,
  props: React.ComponentProps<'style'>,
  identifier?: string,
  cache?: ReturnType<typeof getRequestTags>
) {
  let css = text
  if (identifier !== undefined) {
    let entry = cache?.get(identifier)
    if (!entry || entry.text !== text) {
      entry = { text, css: wrapStyleRules(text) }
      cache?.set(identifier, entry)
    }
    css = entry.css
  }
  // Only the generated sheet may supply style content.
  const styleProps = { ...props }
  delete styleProps.dangerouslySetInnerHTML
  return (
    <style key={identifier} {...styleProps}>
      {css}
    </style>
  )
}
