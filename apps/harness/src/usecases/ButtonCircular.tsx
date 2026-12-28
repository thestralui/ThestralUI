import { useState } from 'react'
import { Button } from '../components/Button'

export function ButtonCircular() {
  const [pinned, setPinned] = useState(false)
  return (
    <Button
      id="circular"
      aria-label="Pin workspace"
      aria-pressed={pinned}
      circular
      onPress={() => setPinned(!pinned)}
    />
  )
}
