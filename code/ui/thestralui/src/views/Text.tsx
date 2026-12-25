import {
  Text as ThestralUIText,
  createStyledHOC,
  isAndroid,
  styled,
  type TextProps,
} from '@thestralui/core'
import { getBodyTextColor } from '@thestralui/text'

const TextFrame = styled(ThestralUIText, { color: 'color' })

export const Text = isAndroid
  ? createStyledHOC(TextFrame, (props: TextProps, ref) => {
      return <TextFrame color={getBodyTextColor()} {...props} ref={ref} />
    })
  : TextFrame
