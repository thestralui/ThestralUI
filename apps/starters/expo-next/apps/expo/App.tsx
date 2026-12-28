import { FieldNotes } from '@starter/design'
import { useColorScheme } from 'react-native'
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context'

export default function App() {
  const scheme = useColorScheme()

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaView style={{ flex: 1 }}>
        <FieldNotes systemTheme={scheme ?? 'light'} />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
