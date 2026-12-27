'use client'

import {
  Text as ThestralUIText,
  createStyledHOC,
  isAndroid,
  isIos,
  styled,
  type TextProps,
} from '@thestralui/core'
import { useBodyTextStyle } from '@thestralui/text/internal-runtime'

const TextFrame = styled(ThestralUIText, { color: 'color' })

export const Text =
  isAndroid || isIos
    ? createStyledHOC(
        TextFrame,
        (props: TextProps, ref) => {
          const defaults = useBodyTextStyle()
          if (defaults?.inline && !props.theme)
            return <ThestralUIText {...props} ref={ref} />
          const caption = !ref && !props.theme && defaults?.render(props)
          if (caption) return caption
          return <TextFrame {...(!props.theme && defaults?.style)} {...props} ref={ref} />
        },
        { disableTheme: true }
      )
    : TextFrame

// The native wrapper chooses a host but preserves its text. Keep this marker
// non-enumerable so a HOC that replaces its children never inherits it.
if (process.env.THESTRALUI_TARGET === 'native' && Text !== TextFrame) {
  Object.defineProperty(Text.staticConfig, Symbol.for('thestralui.forwardsText'), {
    value: true,
  })
}
