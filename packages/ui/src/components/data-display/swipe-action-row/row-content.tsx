import type { Ref } from 'react'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { useTheme } from '../../../styling/theme/useTheme'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { PresentationButton } from '../../actions/button/presentation-button'
import type { RowAction, SwipeActionRowProps } from './swipe-action-row.types'

export const rowSurface = {
  borderRadius: 14,
  borderWidth: 1,
  borderColor: 'border-color',
  backgroundColor: 'background-hover',
  padding: 4,
} as const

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
      backgroundColor="transparent hover:background-press press:background-press"
      outlineOffset={-3}
      aria-label={label}
      testID={testID && testID + '-open'}
      onPress={onOpen}
    >
      {children}
    </PresentationButton>
  )
}

const palette = {
  danger: { fill: '#b42332', ink: '#fff', icon: 'close' },
  neutral: { fill: 'color', ink: 'background', icon: 'check' },
  accent: { fill: 'accent-background', ink: 'accent-color', icon: 'check' },
} as const

export function ActionFace({ action }: { action: RowAction }) {
  const typography = useControlTypography('label')
  const theme = useTheme()
  const tone = action.destructive ? 'danger' : (action.tone ?? 'accent')
  const { fill, ink, icon } =
    tone === 'accent' && !(theme['accent-background'] && theme['accent-color'])
      ? { fill: '#2357b5', ink: '#fff', icon: 'check' as const }
      : palette[tone]
  return (
    <View
      pointerEvents="none"
      flexDirection="row"
      justifyContent="center"
      alignItems="center"
      gap={6}
      borderRadius={10}
      backgroundColor={fill}
      minHeight={48}
      minWidth={48}
      maxWidth="100%"
      paddingInline={12}
      paddingBlock={8}
    >
      <ControlSymbol name={icon} size={typography.token.size} color={ink} />
      <Text {...typography.text} flexShrink={1} overflowWrap="anywhere" color={ink}>
        {action.title}
      </Text>
    </View>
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
  return (
    <PresentationButton
      ref={target}
      testID={testID && testID + '-action'}
      maxWidth="100%"
      aria-label={action.title}
      backgroundColor="transparent"
      opacity="hover:0.92 press:0.8"
      onPress={onPress}
    >
      <ActionFace action={action} />
    </PresentationButton>
  )
}
