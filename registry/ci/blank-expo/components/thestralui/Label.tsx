// Standalone mobile captions use the platform body appearance. An associated
// or interactive label keeps the same hit target as its control.
import {
  createStyledHOC,
  type GetProps,
  isAndroid,
  isWeb,
  styled,
  useThemeScheme,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Label as UiLabel } from '@thestralui/label'
import { getBodyTextColor, labelText } from '@thestralui/text'

const LabelFrame = styled(UiLabel, {
  displayName: 'Label',
  color: 'color press:color-press',
})

export type LabelProps = GetProps<typeof LabelFrame> & { htmlFor?: string }

export const Label = isWeb
  ? LabelFrame
  : createStyledHOC(LabelFrame, (props: LabelProps, ref) => {
      const dark = useThemeScheme() === 'dark'
      const interactive = props.htmlFor || props.onPress || props.onLongPress
      const plain =
        !interactive &&
        !props.render &&
        !props.asChild &&
        !props.size &&
        !props.fontFamily
      return (
        <LabelFrame
          {...(interactive && nativeControlTarget.minimumFrame)}
          {...(plain && labelText)}
          {...(plain && isAndroid && { color: getBodyTextColor(dark) })}
          {...props}
          ref={ref}
        />
      )
    })
