'use client'

import { Text } from '../../../styling/types/native-view'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isAndroid, isIos } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { type TextProps } from '../../../styling/types/types'
import { useBodyTextStyle } from './body-text-provider'

const TextFrame = styled(Text, { color: 'color' })

const SkinText = createText()
export { SkinText as Text }
function createText() {
  const StyledText =
    isAndroid || isIos
      ? createStyledHOC(
          TextFrame,
          (props: TextProps, ref) => {
            const defaults = useBodyTextStyle()
            if (defaults?.inline && !props.theme) return <Text {...props} ref={ref} />
            const caption = !ref && !props.theme && defaults?.render(props)
            if (caption) return caption
            return (
              <TextFrame {...(!props.theme && defaults?.style)} {...props} ref={ref} />
            )
          },
          { disableTheme: true }
        )
      : TextFrame

  // The native wrapper chooses a host but preserves its text. Keep this marker
  // non-enumerable so a HOC that replaces its children never inherits it.
  if (process.env.THESTRALUI_TARGET === 'native' && StyledText !== TextFrame) {
    Object.defineProperty(
      StyledText.staticConfig,
      Symbol.for('thestralui.forwardsText'),
      {
        value: true,
      }
    )
  }

  return StyledText
}
