import { Adapt, Paragraph, Popover, Sheet, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

type Layer = 'a' | 'b' | 'plain'
const placement = {
  allowFlip: true,
  stayInFrame: true,
  offset: 15,
  resize: true,
} as const
const scopes = { a: 'outer-layer', b: 'inner-layer', plain: undefined }

function Open({ layer }: { layer: Layer }) {
  return (
    <Popover.Trigger scope={scopes[layer]} asChild>
      <Button testID={layer + '-trigger'}>Open {layer}</Button>
    </Popover.Trigger>
  )
}
function Surface({ layer, adapt }: { layer: Layer; adapt: boolean }) {
  return (
    <>
      <Popover.Content
        width={300}
        height={300}
        borderWidth={1}
        borderColor="border-color"
        bg="background"
        boxShadow="0 4px 12px shadow-color"
      >
        <Popover.Arrow borderWidth={1} borderColor="border-color" />
        <YStack gap="3" testID={layer + '-popover-content'}>
          <Paragraph size="3">Active layer {layer}</Paragraph>
          <XStack>
            <Popover.Close asChild>
              <Button testID="popover-close">Close layer</Button>
            </Popover.Close>
          </XStack>
        </YStack>
      </Popover.Content>
      {adapt && (
        <Adapt when={true}>
          <Sheet modal transition="medium" dismissOnSnapToBottom>
            <Sheet.Overlay
              backgroundColor="shadow-color"
              transition="lazy"
              opacity="enter:0 exit:0"
            />
            <Sheet.Container testID={layer + '-sheet-contents'} p="4">
              <Sheet.Background />
              <Adapt.Contents />
            </Sheet.Container>
          </Sheet>
        </Adapt>
      )}
    </>
  )
}
export function PopoverScopedCase() {
  const adapt =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('adapt') === 'true'
  return (
    <YStack p="4" gap="4">
      <Popover {...placement}>
        <Open layer="plain" />
        <Surface layer="plain" adapt={adapt} />
      </Popover>
      <Popover {...placement} scope={scopes.a}>
        <Surface layer="a" adapt={adapt} />
        <Popover {...placement} scope={scopes.b}>
          <Open layer="a" />
          <Open layer="b" />
          <Surface layer="b" adapt={adapt} />
        </Popover>
      </Popover>
    </YStack>
  )
}
