import { useDirection } from '../../../hooks/use-direction'
import { View } from '../../../styling/types/native-view'
import { SwipeActionRow as PlatformRow } from '../../surfaces/card/card-interaction'
import { RowBody, RowButton, rowSurface } from './row-content'
import type { SwipeActionRowProps } from './swipe-action-row.types'

export function SystemRow(props: SwipeActionRowProps) {
  const { disabled, readOnly, testID, label, action, style, onOpen, children, fallback } =
    props
  return (
    <View
      {...rowSurface}
      testID={testID}
      style={style}
      direction={useDirection(props.direction)}
      opacity={disabled ? 0.55 : 1}
    >
      {disabled || readOnly ? (
        <RowBody {...props} />
      ) : (
        <PlatformRow
          key={JSON.stringify([testID, label, action.title])}
          testID={testID}
          label={label}
          action={action.tone === 'danger' ? { ...action, destructive: true } : action}
          onOpen={onOpen}
          fallback={
            fallback ??
            ((open) => (
              <View flexDirection="row" alignItems="center" flexWrap="wrap" gap={8}>
                <RowBody {...props} onOpen={open} />
                <RowButton action={action} testID={testID} onPress={action.onPress} />
              </View>
            ))
          }
        >
          {children}
        </PlatformRow>
      )}
    </View>
  )
}
