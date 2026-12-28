import { useEffect, useState } from 'react'
import { Dialog } from '@thestralui/dialog'
import { Popover } from '@thestralui/popover'
import { Toast } from '@thestralui/toast'
import { Paragraph, Sheet, YStack } from 'thestralui'
import { Button } from '../components/Button'

export function IOS26StatusBarPortalCase() {
  const parameters = new URLSearchParams(window.location.search)
  const variant = parameters.get('variant') ?? 'sheet'
  const cycle = parameters.get('autocycle') === '1'
  const forceHost = parameters.get('baseline') === '1'
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const { body } = document
    const rootBackground = root.style.background
    const bodyBackground = body.style.background
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    const originalViewport = viewport?.content
    root.style.background = body.style.background = '#e9e9e9'
    if (viewport && !viewport.content.includes('viewport-fit')) {
      viewport.content = [viewport.content, 'viewport-fit=cover']
        .filter(Boolean)
        .join(', ')
    }
    return () => {
      root.style.background = rootBackground
      body.style.background = bodyBackground
      if (viewport && originalViewport !== undefined) viewport.content = originalViewport
    }
  }, [])
  useEffect(() => {
    if (!cycle) return
    const opening = setTimeout(() => setVisible(true), 1000)
    const closing = setTimeout(() => setVisible(false), 3000)
    return () => {
      clearTimeout(opening)
      clearTimeout(closing)
    }
  }, [cycle])

  return (
    <>
      <div style={{ height: '100lvh', backgroundColor: '#111' }} />
      <div style={{ height: '150vh' }} />
      <YStack position="absolute" top={100} left={20} right={20} zIndex={10} gap="4">
        <Paragraph data-testid="variant-label" color="white">
          variant: {variant}
        </Paragraph>
        <Button data-testid="toggle" onPress={() => setVisible((open) => !open)}>
          {visible ? 'Close' : 'Open'}
        </Button>
      </YStack>
      {variant === 'sheet' && (
        <Sheet
          modal
          open={visible}
          onOpenChange={setVisible}
          dismissOnSnapToBottom
          snapPoints={[40]}
          portalProps={forceHost ? { hidden: false } : undefined}
        >
          <Sheet.Overlay opacity="0.5 enter:0 exit:0" />
          <Sheet.Container data-testid="sheet-frame" padding="4">
            <Sheet.Background bg="background" />
            <Paragraph>Sheet portal sample</Paragraph>
            <Button data-testid="sheet-close" onPress={() => setVisible(false)}>
              Close
            </Button>
          </Sheet.Container>
        </Sheet>
      )}
      {variant === 'popover' && (
        <Popover open={visible} onOpenChange={setVisible} keepChildrenMounted>
          <Popover.Trigger asChild>
            <Button data-testid="popover-trigger" position="absolute" top={200} left={20}>
              Trigger
            </Button>
          </Popover.Trigger>
          <Popover.Content data-testid="popover-content">
            <Paragraph>Popover portal sample</Paragraph>
          </Popover.Content>
        </Popover>
      )}
      {variant === 'dialog' && (
        <Dialog modal open={visible} onOpenChange={setVisible} keepChildrenMounted>
          <Dialog.Portal>
            <Dialog.Overlay key="overlay" />
            <Dialog.Content key="content" data-testid="dialog-content">
              <Paragraph>Dialog portal sample</Paragraph>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      )}
      {variant === 'toast' && (
        <Toast position="bottom-right">
          <Toast.Viewport>
            <Toast.List />
          </Toast.Viewport>
        </Toast>
      )}
    </>
  )
}
