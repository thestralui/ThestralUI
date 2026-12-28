import { createRoot } from 'react-dom/client'
import { Text, View } from 'thestralui'

function Rule7Fixed() {
  return (
    <View data-testid="zero-root" p={24}>
      <Text data-testid="zero-text" color="background">
        static
      </Text>
    </View>
  )
}

createRoot(document.getElementById('root')!).render(<Rule7Fixed />)
