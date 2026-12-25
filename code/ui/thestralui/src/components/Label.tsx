// Standalone mobile captions use the platform body appearance. An associated
// or interactive label keeps the same hit target as its control.
import { createStyledHOC, type GetProps, isWeb, styled } from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Label as UiLabel } from '@thestralui/label'
import { labelText } from '@thestralui/text'

const LabelFrame = styled(UiLabel, {
  displayName: 'Label',
  color: 'color press:color-press',
})

export type LabelProps = GetProps<typeof LabelFrame> & { htmlFor?: string }

export const Label = isWeb
  ? LabelFrame
  : createStyledHOC(LabelFrame, (props: LabelProps, ref) => {
      const interactive = props.htmlFor || props.onPress || props.onLongPress
      return (
        <LabelFrame
          {...(interactive
            ? nativeControlTarget.minimumFrame
            : !props.size && !props.fontFamily && labelText)}
          {...props}
          ref={ref}
        />
      )
    })
