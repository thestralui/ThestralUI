import { createAnimations } from '@thestralui/animations-reanimated'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI({
  ...getDefaultThestralUIConfig('web'),
  animations: createAnimations({}),
})

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <>
      <button type="button" id="previous">
        Previous
      </button>
      <View
        id="action"
        transition="200ms"
        opacity={1}
        onPress={() => setCount((n) => n + 1)}
      >
        <span>Count {count}</span>
      </View>
      <button type="button">Next</button>
    </>
  )
}

export function mount() {
  const root = createRoot(document.body.appendChild(document.createElement('main')))
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Counter />
      </ThestralUIProvider>
    )
  )
}
