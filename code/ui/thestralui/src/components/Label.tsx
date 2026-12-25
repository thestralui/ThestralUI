'use client'

// Standalone mobile captions use the platform body appearance. An associated
// or interactive label keeps the same hit target as its control.
import {
  createStyledHOC,
  type GetProps,
  isAndroid,
  isWeb,
  styled,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Label as UiLabel } from '@thestralui/label'
import { getBodyTextColor, labelText } from '@thestralui/text'
import { withPlainLabel } from '@thestralui/text/internal-runtime'

const LabelFrame = styled(UiLabel, {
  displayName: 'Label',
  color: isWeb ? 'color press:color-press' : 'color',
})

export type LabelProps = GetProps<typeof LabelFrame> & { htmlFor?: string }

export const Label = isWeb
  ? LabelFrame
  : createStyledHOC(
      LabelFrame,
      withPlainLabel((props: LabelProps, ref) => {
        const interactive = props.htmlFor || props.onPress || props.onLongPress
        const plain =
          !interactive &&
          !props.theme &&
          !props.render &&
          !props.asChild &&
          !props.size &&
          !props.fontFamily
        return (
          <LabelFrame
            {...(interactive && {
              ...nativeControlTarget.minimumFrame,
              color: 'color press:color-press',
            })}
            {...(plain && labelText)}
            {...(plain && isAndroid && { color: getBodyTextColor() })}
            {...props}
            ref={ref}
          />
        )
      }),
      { disableTheme: true }
    )
