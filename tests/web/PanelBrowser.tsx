import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
function Scene({ mode }: { mode: string }) {
  const [open, change] = useState(false)
  const script = mode === 'script' || mode === 'anchored'
  const responsive = mode === 'rtl' || mode === 'size' || mode === 'responsive'
  return (
    <>
      <input id="editor" aria-label="Editor" />
      {script && (
        <button type="button" id="launch" onClick={() => change(true)}>
          Open
        </button>
      )}
      <Popover
        native={responsive}
        hoverable={mode === 'hover'}
        offset={mode === 'size' ? 28 : 8}
        placement={mode === 'size' ? 'top-end' : 'bottom-end'}
        open={open}
        onOpenChange={change}
      >
        {mode === 'anchored' && (
          <Popover.Anchor position="fixed" left={460} top={176} width={40} height={20} />
        )}
        {!script && (
          <Popover.Trigger asChild>
            <button
              id="trigger"
              type="button"
              style={{ position: 'fixed', left: 460, top: 176 }}
            >
              Routes
            </button>
          </Popover.Trigger>
        )}
        <Popover.Content
          aria-label="Route actions"
          {...(mode === 'responsive' && {
            onOpenAutoFocus: () => events.push('opened'),
            onCloseAutoFocus: () => events.push('closed'),
            onEscapeKeyDown: (details) => {
              events.push(details.reason)
              details.cancel()
            },
            onPointerDownOutside: (details) => {
              events.push(details.reason)
              details.cancel()
            },
            onInteractOutside: (details) => events.push(details.interaction),
          })}
          backgroundColor="white"
          padding={12}
          {...(mode === 'size' && { width: 230 })}
          {...(mode === 'modal' && { trapFocus: true })}
        >
          <button type="button" id="first">
            Add route
          </button>
          {mode === 'nested' && (
            <Popover>
              <Popover.Trigger asChild>
                <button id="child-trigger" type="button">
                  Stops
                </button>
              </Popover.Trigger>
              <Popover.Content trapFocus aria-label="Stops">
                <input id="child-first" aria-label="Station" />
                <Popover.Close asChild>
                  <button id="child-end" type="button">
                    Save stop
                  </button>
                </Popover.Close>
              </Popover.Content>
            </Popover>
          )}
          <Popover.Close asChild>
            <button id="end" type="button">
              Done
            </button>
          </Popover.Close>
        </Popover.Content>
      </Popover>
      <button type="button" id="outside">
        Outside
      </button>
    </>
  )
}
export function show(mode: string) {
  document.documentElement.dir = mode === 'rtl' ? 'rtl' : 'ltr'
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Scene mode={mode} />
      </ThestralUIProvider>
    )
  )
}
