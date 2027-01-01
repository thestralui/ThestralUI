import type { Ref } from 'react'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import type { SwipeActionRowProps } from './swipe-action-row.types'

export function RowBody({
  children,
  label,
  onOpen,
  testID,
  disabled,
}: SwipeActionRowProps) {
  if (!onOpen || disabled)
    return (
      <View flex={1} minWidth={0} justifyContent="center" minHeight={48}>
        {children}
      </View>
    )
  return (
    <PresentationButton
      flex={1}
      minWidth={0}
      minHeight={48}
      justifyContent="flex-start"
      aria-label={label}
      testID={testID && testID + '-open'}
      onPress={onOpen}
    >
      {children}
    </PresentationButton>
  )
}

export function RowButton({
  action,
  testID,
  onPress,
  target,
}: Pick<SwipeActionRowProps, 'action' | 'testID'> & {
  onPress(): void
  target?: Ref<View>
}) {
  const typography = useControlTypography('label')
  return (
    <PresentationButton
      ref={target}
      testID={testID && testID + '-action'}
      minHeight={48}
      minWidth={48}
      maxWidth="100%"
      paddingInline={12}
      paddingBlock={8}
      backgroundColor="background-hover"
      aria-label={action.title}
      onPress={onPress}
    >
      <Text
        {...typography.text}
        flexShrink={1}
        overflowWrap="anywhere"
        color={action.destructive ? 'red11' : 'color'}
      >
        {action.title}
      </Text>
    </PresentationButton>
  )
}
