import { Adapt, Button, Paragraph, Popover, XStack, YStack } from 'thestralui'
import { ExitSheet, useExitProbe } from '../components/ExitSheet'

export function PopoverAdaptSheetUnmountCase() {
  const [open, change] = useExitProbe('__popoverSetOpen')
  const dismiss = () => change(false)
  return (
    <YStack items="center" gap="4" p="4">
      <Popover open={open} onOpenChange={change}>
        <Popover.Trigger asChild>
          <Button testID="open-popover">Inspect fitted sheet</Button>
        </Popover.Trigger>
        <Adapt when="max-md">
          <ExitSheet dismiss={dismiss} />
        </Adapt>
        <Popover.Content
          p="4"
          borderWidth={0.5}
          borderColor="color-5"
          bg="background"
          opacity="enter:0 exit:0"
          y="enter:-10px exit:-10px"
        >
          <YStack gap="3">
            <Paragraph testID="popover-content-marker">Fitted sheet body</Paragraph>
            <XStack justify="flex-end" gap="3">
              <Button testID="close-popover" onPress={dismiss}>
                Dismiss sheet
              </Button>
            </XStack>
          </YStack>
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
