import { useState } from 'react'
import { Adapt, Dialog, Paragraph, Popover, Sheet } from 'thestralui'
import { Button } from '../components/Button'

export function AdaptNestedBoundaryCase() {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  return (
    <Dialog modal onOpenChange={setOuter} open={outer}>
      <Dialog.Trigger asChild>
        <Button testID="open-dialog">Inspect boundary</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay opacity="0.5 enter:0 exit:0" />
        <Dialog.Content testID="dialog-content" width={420} gap="3" p="4">
          <Dialog.Title>Outer boundary</Dialog.Title>
          <Dialog.Description testID="dialog-content-marker">
            Dialog content
          </Dialog.Description>
          {/* Keep this element visible to the outer component's Adapt lookup. */}
          <Popover onOpenChange={setInner} open={inner}>
            <Popover.Trigger asChild>
              <Button testID="open-popover">Inspect sheet</Button>
            </Popover.Trigger>
            <Popover.Content padding="3" bg="background">
              <Paragraph testID="popover-content-marker">Popover content</Paragraph>
            </Popover.Content>
            <Adapt when>
              <Sheet modal zIndex={250_000} snapPointsMode="fit" transition="medium">
                <Sheet.Overlay opacity="enter:0 exit:0" bg="shadow-6" />
                <Sheet.Handle bg="color-5" />
                <Sheet.Container testID="sheet-frame" p="3">
                  <Sheet.Background borderRadius="6" bg="background" />
                  <Sheet.ScrollView>
                    <Adapt.Contents />
                  </Sheet.ScrollView>
                </Sheet.Container>
              </Sheet>
            </Adapt>
          </Popover>
          <Dialog.Close asChild>
            <Button testID="close-dialog">Close boundary</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
