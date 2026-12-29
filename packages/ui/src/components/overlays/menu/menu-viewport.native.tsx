import { ScrollView } from '../../layout/scroll-view'
import { useWindowDimensions } from '../../../styling/ports/native-host'

export function MenuViewport({ children }: { children: React.ReactNode }) {
  const { height } = useWindowDimensions()
  // Leave the default ten-point popper clearance on both edges.
  return (
    <ScrollView
      flexGrow={0}
      flexShrink={1}
      alignSelf="stretch"
      maxHeight={Math.max(0, height - 20)}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}
