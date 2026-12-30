import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import {
  Popper,
  PopperAnchor,
  PopperContent,
  type PopperProps,
} from 'thestralui/unstyled'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))

export function longPanel(
  kind: 'popover' | 'tooltip',
  options: Pick<PopperProps, 'stayInFrame' | 'resize'> = {}
) {
  const trigger = <button type="button">Details</button>
  const message = (
    <span>
      Changes to the notification settings will apply to all members of this workspace.
    </span>
  )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div style={{ textAlign: 'center', paddingTop: 40 }}>
          {kind === 'popover' ? (
            <Popover open {...options}>
              <Popover.Trigger asChild>{trigger}</Popover.Trigger>
              <Popover.Content>{message}</Popover.Content>
            </Popover>
          ) : (
            <Tooltip open {...options}>
              <Tooltip.Trigger asChild>{trigger}</Tooltip.Trigger>
              <Tooltip.Content>{message}</Tooltip.Content>
            </Tooltip>
          )}
        </div>
      </ThestralUIProvider>
    )
  )
}

export function mount(
  options: PopperProps & { anchored?: boolean; capped?: boolean } = {}
) {
  const { anchored = true, capped = false, ...position } = options
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Popper placement="top" {...position}>
          {anchored && (
            <PopperAnchor asChild>
              <button type="button" style={{ position: 'fixed', top: 12, left: 12 }}>
                Options
              </button>
            </PopperAnchor>
          )}
          <PopperContent
            id="popup"
            backgroundColor="lightblue"
            width={220}
            height={120}
            {...(capped && { maxHeight: 65, maxWidth: 120 })}
          >
            <button type="button" id="action">
              Details
            </button>
          </PopperContent>
        </Popper>
      </ThestralUIProvider>
    )
  )
}

let offset = 0
let contentDocument: Document
// A separately bootstrapped iframe needs its own copy of the generated CSS.
export function syncStyles() {
  if (contentDocument === document) return
  const style = contentDocument.createElement('style')
  style.textContent = [
    config.getCSS(),
    ...Array.from(document.styleSheets, (sheet) =>
      Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n')
    ),
  ].join('\n')
  contentDocument.head.replaceChildren(style)
}

// Move just the measured rect. No mutation or document scroll should
// incidentally trigger the observer being tested.
export function viewport(embedded: boolean) {
  const frame = embedded
    ? document.body.appendChild(document.createElement('iframe'))
    : null
  const doc = frame?.contentDocument ?? document
  contentDocument = doc
  const container = doc.body.appendChild(doc.createElement('div'))
  const target = createRoot(container)
  flushSync(() =>
    target.render(
      <ThestralUIProvider config={config}>
        <Popper placement="bottom" stayInFrame={false} allowFlip={false}>
          <PopperAnchor asChild>
            <button
              type="button"
              ref={(node) => {
                if (node)
                  node.getBoundingClientRect = () => new DOMRect(70 + offset, 20, 60, 30)
              }}
            >
              Anchor
            </button>
          </PopperAnchor>
          <PopperContent id="popup" width={100} height={26}>
            Actions
          </PopperContent>
        </Popper>
      </ThestralUIProvider>
    )
  )
}

export function move(embedded: boolean) {
  offset = 32
  const owner = embedded
    ? document.querySelector('iframe')!.contentWindow!
    : window.visualViewport!
  owner.dispatchEvent(new Event('resize'))
}
