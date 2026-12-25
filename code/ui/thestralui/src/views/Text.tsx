import {
  Text as ThestralUIText,
  createStyledHOC,
  isAndroid,
  styled,
  useThemeScheme,
  type TextProps,
} from '@thestralui/core'
import { getBodyTextColor } from '@thestralui/text'

const TextFrame = styled(ThestralUIText, { color: 'color' })

export const Text = isAndroid
  ? createStyledHOC(TextFrame, (props: TextProps, ref) => {
      const dark = useThemeScheme() === 'dark'
      return <TextFrame color={getBodyTextColor(dark)} {...props} ref={ref} />
    })
  : TextFrame
