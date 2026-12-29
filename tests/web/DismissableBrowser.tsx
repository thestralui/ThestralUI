import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dismissable, DismissableBranch } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { flushSync, createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
const frame = document.body.appendChild(document.createElement('iframe'))
const branches = new Set<HTMLElement>()
export const events: string[] = []
export const outside = document.body.appendChild(document.createElement('button'))
outside.type = 'button'
outside.id = 'outside'
outside.textContent = 'Outside'
const frameOutside = frame.contentDocument!.body.appendChild(
  document.createElement('button')
)
frameOutside.textContent = 'Outside frame'
frameOutside.type = 'button'
frameOutside.id = 'frame-outside'

export interface Settings {
  nested?: boolean
  other?: boolean
  swapped?: boolean
  modal?: boolean
  closed?: boolean
  iframe?: boolean
  sheet?: boolean
  scopedBranch?: boolean
  inspectEscape?: boolean
}

export function render(settings: Settings = {}) {
  const { nested, other, swapped, modal, closed, iframe, sheet, scopedBranch } = settings
  const upper = (
    <Dismissable
      disableOutsidePointerEvents={modal}
      onDismiss={(details) => events.push('upper-' + details.reason)}
    >
      <button id="upper" type="button">
        Upper
      </button>
    </Dismissable>
  )
  const LowerHost = swapped ? 'article' : 'section'
  const lower = (
    <Dismissable
      asChild
      disableOutsidePointerEvents={modal && !other}
      forceUnmount={closed}
      branches={scopedBranch ? branches : undefined}
      onDismiss={(details) => events.push('lower-' + details.reason)}
      onInteractOutside={(details) => events.push('interact-' + details.reason)}
      onEscapeKeyDown={(details) => {
        const event = details.event
        if (settings.inspectEscape) {
          const native: KeyboardEvent | undefined = event?.nativeEvent
          events.push(native instanceof KeyboardEvent ? 'native' : 'missing')
          events.push(typeof event?.persist)
          events.push(typeof event?.isDefaultPrevented)
          events.push(typeof event?.isPropagationStopped)
        }
        events.push(event instanceof KeyboardEvent ? 'dom-escape' : 'foreign-escape')
      }}
    >
      <LowerHost>
        <button style={{ pointerEvents: 'auto' }} id="lower" type="button">
          Lower
        </button>
        {nested && upper}
      </LowerHost>
    </Dismissable>
  )

  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        {iframe ? createPortal(lower, frame.contentDocument!.body) : lower}
        {other && upper}
        {scopedBranch && (
          <DismissableBranch>
            <button type="button" id="branch">
              Branch
            </button>
          </DismissableBranch>
        )}
        {sheet && (
          <Sheet
            modal
            open
            onOpenChange={(open: boolean) => {
              if (!open) events.push('sheet-escape')
            }}
          >
            <Sheet.Container>
              <button type="button">Sheet content</button>
            </Sheet.Container>
          </Sheet>
        )}
      </ThestralUIProvider>
    )
  )
  events.length = 0
}
