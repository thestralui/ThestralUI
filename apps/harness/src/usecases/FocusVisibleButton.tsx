import { Button } from 'thestralui'

export function FocusVisibleButton() {
  return (
    <Button
      id="focus-visible-button"
      borderWidth="1px focus-visible:2px"
      borderColor="red"
    >
      Keyboard focus
    </Button>
  )
}
