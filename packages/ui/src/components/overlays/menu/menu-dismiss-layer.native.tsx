import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { View } from '../../../styling/types/native-view'

export function MenuDismissLayer({ onDismiss }: { onDismiss: () => void }) {
  const messages = useMessages()
  return (
    <View
      inset={0}
      position="absolute"
      aria-label={messages['menu.close']}
      onPress={onDismiss}
    />
  )
}
