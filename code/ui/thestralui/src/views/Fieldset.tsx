import type { GetProps } from '@thestralui/core'
import {
  ComponentContext,
  createStyledHOC,
  isWeb,
  styled,
  useConfiguration,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'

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
      />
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
        alignItems: 'center',
      },
    },
  } as const,
})

export type FieldsetProps = GetProps<typeof Fieldset>
