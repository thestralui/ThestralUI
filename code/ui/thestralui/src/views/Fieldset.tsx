import type { GetProps } from '@thestralui/core'
import {
  ComponentContext,
  createStyledHOC,
  isWeb,
  styled,
  Text,
  useConfiguration,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { wrapChildrenInText } from '@thestralui/text'

const FieldsetStack = createStyledHOC(YStack, function FieldsetStack(props, ref) {
  const parent = useConfiguration()
  const disabled = parent.fieldsetDisabled || !!props.disabled
  return (
    <ComponentContext.Provider {...parent} fieldsetDisabled={disabled}>
      <YStack
        {...props}
        ref={ref}
        disabled={disabled}
        pointerEvents={!isWeb && disabled ? 'none' : props.pointerEvents}
      >
        {isWeb ? props.children : wrapChildrenInText(Text, { children: props.children })}
      </YStack>
    </ComponentContext.Provider>
  )
})

export const Fieldset = styled(FieldsetStack, {
  displayName: 'Fieldset',
  className: 'tm-fieldset',
  render: 'fieldset',

  // remove browser default styling
  display: 'flex',
  borderWidth: 0,

  variants: {
    horizontal: {
      true: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
      },
      false: {
        flexDirection: 'column',
        alignItems: 'stretch',
        flexWrap: 'nowrap',
      },
    },
  } as const,
})

export type FieldsetProps = GetProps<typeof Fieldset>
