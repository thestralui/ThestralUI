import { AlertDialog, Button, styled, XStack } from 'thestralui'

const Shade = styled(AlertDialog.Overlay, {
  transition: 'quick',
  backgroundColor: 'gray',
  opacity: '0.7 enter:0',
})
export function OverlayStyled() {
  return (
    <XStack gap="3" padding="4">
      {(['inline', 'styled'] as const).map((mode) => (
        <AlertDialog key={mode}>
          <AlertDialog.Trigger asChild>
            <Button testID={`overlay-${mode}-trigger`}>{`Open ${mode} overlay`}</Button>
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            {mode === 'styled' ? (
              <Shade testID="overlay-styled" />
            ) : (
              <AlertDialog.Overlay
                testID="overlay-inline"
                transition="quick"
                bg="gray"
                opacity="0.7 enter:0"
              />
            )}
            <AlertDialog.Content>
              <AlertDialog.Title>Overlay sample</AlertDialog.Title>
              <AlertDialog.Description>{mode}</AlertDialog.Description>
              <AlertDialog.Cancel asChild>
                <Button>Close</Button>
              </AlertDialog.Cancel>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog>
      ))}
    </XStack>
  )
}
