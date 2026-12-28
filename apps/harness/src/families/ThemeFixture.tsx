import { Button, Theme } from 'thestralui'
import { useState } from 'react'

export function ThemeFixture() {
  const [accent, setAccent] = useState(false)
  return (
    <Theme name={accent ? 'blue' : 'green'}>
      <Button onPress={() => setAccent(!accent)}>Change accent</Button>
    </Theme>
  )
}
