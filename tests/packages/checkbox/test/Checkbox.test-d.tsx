import { style, styled } from 'thestralui/styling'

import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'

const CheckboxSkin = styled(Checkbox, {
  displayName: 'TypeTestCheckbox',
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: 1,

  variants: {
    size: {
      compact: {
        width: 18,
        height: 18,
        borderRadius: 4,
      },
    },
  } as const,
})

const CheckboxIndicatorSkin = styled(Checkbox.Indicator, {
  displayName: 'TypeTestCheckboxIndicator',
  width: '50%',
  height: '50%',
  backgroundColor: 'color',
})

const activeStyle = style({ backgroundColor: 'background-press' })

export const CheckboxPartsTypeTest = () => (
  <CheckboxSkin
    aria-label="type test"
    size="compact"
    backgroundColor="background"
    activeStyle={activeStyle}
  >
    <CheckboxIndicatorSkin />
  </CheckboxSkin>
)

type ActiveStyle = React.ComponentProps<typeof Checkbox>['activeStyle']
type MustBeFalse<T extends false> = T
export type CheckboxRejectsPlainActiveStyle = MustBeFalse<
  { opacity: 0.5 } extends ActiveStyle ? true : false
>

export const CheckboxDirectStyleTypeTest = () => (
  <Checkbox width={20} height={20} borderRadius="2">
    <Checkbox.Indicator opacity={0.5} />
  </Checkbox>
)
