// Styled Label = the unstyled @thestralui/ui Label behavior (label element, flex
// alignment, selection/cursor resets, the size-derived font mechanism, and the
// htmlFor/aria wiring) + the default v2-look skin (theme text color + the press
// color feedback). Single skin definition; the shadcn registry item is generated
// from this file.
import { type GetProps, styled } from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Label as UiLabel } from '@thestralui/label'

export const Label = styled(UiLabel, {
  displayName: 'Label',
  ...nativeControlTarget.minimumFrame,
  color: 'color press:color-press',
})

export type LabelProps = GetProps<typeof Label> & {
  htmlFor?: string
}
