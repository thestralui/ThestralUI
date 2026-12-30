import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  Tooltip,
  TooltipGroup,
  TooltipSimple,
  closeOpenTooltips,
} from '@thestralui/ui/components/overlays/tooltip/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { createRef, type ReactNode } from 'react'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const inner = createRef<HTMLButtonElement>(),
  outer = createRef<HTMLButtonElement>()
export const changes: boolean[] = []
export const focusEvents: string[] = []
export { closeOpenTooltips }
export function show(mode: string) {
  const scope = mode === 'touch' || mode === 'scoped' ? 'info' : undefined
  const simple = ['simple', 'rtl', 'narrow', 'empty'].includes(mode)
  const label =
    mode === 'narrow'
      ? 'Information about available departure times and reserved seating on the long distance services.'
      : 'Extra details'
  let content: ReactNode
  if (simple) {
    content = (
      <TooltipSimple
        label={label}
        disabled={mode === 'empty'}
        open
        placement="bottom-start"
        {...{ ref: outer }}
      >
        {mode === 'empty' ? null : (
          <button id="target" ref={inner} type="button">
            Help
          </button>
        )}
      </TooltipSimple>
    )
  } else {
    content = (
      <Tooltip
        scope={scope}
        delay={
          mode === 'disable'
            ? 180
            : mode === 'dwell'
              ? 40
              : mode === 'warm'
                ? { open: 0, close: 500 }
                : 0
        }
        restMs={mode === 'dwell' ? 240 : 0}
        disableAutoCloseOnScroll={mode === 'manual'}
        onOpenChange={(value) => changes.push(value)}
        {...(mode === 'focus' || mode === 'layer' ? { open: true } : {})}
      >
        <Tooltip.Trigger scope={scope} asChild>
          <button id="target" type="button">
            Help
          </button>
        </Tooltip.Trigger>
        <Tooltip.Content
          scope={scope}
          {...(mode === 'focus' && {
            alwaysDisable: { dismiss: true },
            onOpenAutoFocus: () => focusEvents.push('open'),
          })}
        >
          <span id="details">{label}</span>
          {mode === 'focus' && (
            <button type="button" id="inside">
              More
            </button>
          )}
        </Tooltip.Content>
      </Tooltip>
    )
    if (mode === 'layer') content = <Tooltip zIndex={812345}>{content}</Tooltip>
    if (mode === 'warm')
      content = <TooltipGroup delay={{ open: 0, close: 0 }}>{content}</TooltipGroup>
  }
  document.documentElement.dir = mode === 'rtl' ? 'rtl' : 'ltr'
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div style={{ paddingTop: 40, textAlign: 'center' }}>
          <input id="editor" aria-label="Subject" />
          <div id="scroller" style={{ overflow: 'auto', height: 80 }}>
            <div style={{ height: 280, paddingTop: 15 }}>{content}</div>
          </div>
          <button type="button" id="last">
            Next
          </button>
        </div>
      </ThestralUIProvider>
    )
  )
}
