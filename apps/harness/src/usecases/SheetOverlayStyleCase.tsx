import { useState, type ReactNode } from 'react'
import { Button, Paragraph, Sheet, YStack } from 'thestralui'

function EscapePanel({
  modal,
  visible,
  toggle,
  height,
  frame,
  children,
}: {
  modal?: boolean
  visible: boolean
  toggle: (value: boolean) => void
  height: number
  frame: string
  children: ReactNode
}) {
  return (
    <Sheet
      modal={modal}
      open={visible}
      onOpenChange={toggle}
      transition="quick"
      snapPoints={[height]}
    >
      <Sheet.Overlay />
      <Sheet.Container testID={frame} padding="3">
        <Sheet.Background />
        {children}
      </Sheet.Container>
    </Sheet>
  )
}

function LiveOverlay() {
  const [visible, changeVisibility] = useState(false)
  const [alternate, setAlternate] = useState(false)
  const revision = alternate ? 'alternate' : 'initial'
  return (
    <>
      <Button testID="sheet-overlay-style-open" onPress={() => changeVisibility(true)}>
        Inspect backdrop
      </Button>
      <Sheet
        modal
        open={visible}
        onOpenChange={changeVisibility}
        snapPoints={[45]}
        dismissOnSnapToBottom
        transition="quick"
      >
        <Sheet.Overlay
          testID="sheet-overlay-style-overlay"
          data-overlay-state={revision}
          transition="quick"
          opacity="0.61 enter:0 exit:0"
          bg={alternate ? 'rgba(10, 120, 80, 0.35)' : 'rgba(210, 40, 40, 0.35)'}
        >
          <Paragraph testID="sheet-overlay-style-overlay-copy">
            {revision} overlay props
          </Paragraph>
        </Sheet.Overlay>
        <Sheet.Container testID="sheet-overlay-style-frame" padding="3">
          <Sheet.Background />
          <Paragraph>Backdrop controls</Paragraph>
          <Button
            testID="sheet-overlay-style-close"
            onPress={() => changeVisibility(false)}
          >
            Close panel
          </Button>
          <Button
            testID="sheet-overlay-style-toggle"
            onPress={() => setAlternate((prior) => !prior)}
          >
            Change backdrop
          </Button>
        </Sheet.Container>
      </Sheet>
    </>
  )
}

function IndependentPanels() {
  const [modal, setModal] = useState(false)
  const [ordinary, setOrdinary] = useState(false)
  return (
    <>
      <Paragraph testID="sheet-escape-modal-state">
        {modal ? 'modal-open' : 'modal-closed'}
      </Paragraph>
      <Button testID="sheet-escape-modal-open" onPress={() => setModal(true)}>
        Open modal
      </Button>
      <EscapePanel
        frame="sheet-escape-modal-frame"
        modal
        visible={modal}
        toggle={setModal}
        height={35}
      >
        <Paragraph>Modal content</Paragraph>
      </EscapePanel>
      <Paragraph testID="sheet-escape-nonmodal-state">
        {ordinary ? 'nonmodal-open' : 'nonmodal-closed'}
      </Paragraph>
      <Button testID="sheet-escape-nonmodal-open" onPress={() => setOrdinary(true)}>
        Open nonmodal
      </Button>
      <EscapePanel
        frame="sheet-escape-nonmodal-frame"
        visible={ordinary}
        toggle={setOrdinary}
        height={35}
      >
        <Paragraph>Nonmodal content</Paragraph>
      </EscapePanel>
    </>
  )
}

function NestedPanels() {
  const [parent, setParent] = useState(false)
  const [child, setChild] = useState(false)
  return (
    <>
      <Paragraph testID="sheet-escape-nested-parent-state">
        {parent ? 'parent-open' : 'parent-closed'}
      </Paragraph>
      <Paragraph testID="sheet-escape-nested-child-state">
        {child ? 'child-open' : 'child-closed'}
      </Paragraph>
      <Button testID="sheet-escape-nested-parent-open" onPress={() => setParent(true)}>
        Open stack
      </Button>
      <EscapePanel
        frame="sheet-escape-nested-parent-frame"
        modal
        visible={parent}
        toggle={setParent}
        height={55}
      >
        <Paragraph>Outer modal</Paragraph>
        <Button testID="sheet-escape-nested-child-open" onPress={() => setChild(true)}>
          Add inner modal
        </Button>
        <EscapePanel
          frame="sheet-escape-nested-child-frame"
          modal
          visible={child}
          toggle={setChild}
          height={35}
        >
          <Paragraph>Inner modal</Paragraph>
        </EscapePanel>
      </EscapePanel>
    </>
  )
}

export function SheetOverlayStyleCase() {
  return (
    <YStack padding="3" gap="2">
      <LiveOverlay />
      <IndependentPanels />
      <NestedPanels />
    </YStack>
  )
}
