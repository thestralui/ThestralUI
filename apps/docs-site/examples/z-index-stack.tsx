import { useState } from 'react'
import { Button, Portal, Surface, Text } from 'thestralui'

export const summary = 'Place a non-interactive notice in a layer above the page.'
export const variants =
  'Portal uses the stacking context when stackZIndex is enabled. Set an explicit zIndex when an overlay needs a fixed layer.'
export const accessibility =
  'Layer position only changes painting. Use a status region for a notice and keep the toggle reachable while the notice is visible.'

export default function Example() {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <Button onPress={() => setVisible(!visible)} aria-pressed={visible}>
        {visible ? 'Hide notice' : 'Show notice'}
      </Button>
      {visible && (
        <Portal stackZIndex style={{ alignItems: 'flex-end', padding: 16 }}>
          <Surface role="status" filled outlined rounded p="3">
            <Text>Reading mode is active.</Text>
          </Surface>
        </Portal>
      )}
    </>
  )
}
