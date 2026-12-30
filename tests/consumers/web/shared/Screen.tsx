import { ThestralUIProvider, Text, useDidFinishSSR } from 'thestralui/styling'
import { createThestralUI } from 'thestralui'
import { useState } from 'react'

const config = createThestralUI({ themes: { light: { color: '#125456' } } })

export default function Screen() {
  const [count, setCount] = useState(0)
  const ready = useDidFinishSSR()

  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Text testID="packed-screen">Packed {count}</Text>
      <button type="button" disabled={!ready} onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </ThestralUIProvider>
  )
}
