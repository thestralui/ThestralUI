import '@starter/design/styles.css'
import { FieldNotes } from '@starter/design'
import { useColorScheme } from 'react-native'

export default function App() {
  const scheme = useColorScheme()
  return <FieldNotes systemTheme={scheme ?? 'light'} />
}
