import { useWindowDimensions } from '../components/fixtureHosts'
import { Button, Dialog, H1, Sheet, YStack } from 'thestralui'

export function TestModal({ ordinal = 1 }: { ordinal?: number }) {
  const viewport = useWindowDimensions()
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button>Open dialog {ordinal}</Button>
      </Dialog.Trigger>
      <Dialog.Adapt when="md">
        <Sheet modal snapPoints={[20, 40, 80]}>
          <Sheet.Overlay
            width={viewport.width}
            height={viewport.height}
            bg="background"
          />
          <Sheet.Handle
            position="absolute"
            top={-40}
            height={10}
            width="25%"
            alignSelf="center"
          />
          <Sheet.Container theme="red">
            <Sheet.Background />
            <Sheet.ScrollView>
              <Dialog.Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Dialog.Adapt>
      <Dialog.Portal>
        <Dialog.Content>
          <YStack padding="4" gap="4">
            <H1>Adapted dialog {ordinal}</H1>
            <H1>Scroll area for dialog {ordinal}</H1>
          </YStack>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

export function CrashAdaptSheet() {
  return Array.from({ length: 100 }, (_, index) => (
    <TestModal key={index} ordinal={index + 1} />
  ))
}
