import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Button } from 'thestralui/button'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const events: string[] = []
export function render(
  mode: 'button' | 'nested' | 'default' | 'scroll' | 'touch' | 'outside'
) {
  const menu = (
    <ContextMenu
      modal={false}
      onOpenChange={(open) => events.push(open ? 'open' : 'close')}
    >
      {mode === 'button' ? (
        <ContextMenu.Trigger asChild>
          <Button data-testid="trigger">More actions</Button>
        </ContextMenu.Trigger>
      ) : mode === 'touch' || mode === 'outside' ? (
        <ContextMenu.Trigger asChild>
          <button
            type="button"
            data-testid="trigger"
            onClick={() => events.push('click')}
          >
            Menu
          </button>
        </ContextMenu.Trigger>
      ) : (
        <ContextMenu.Trigger data-testid="trigger">Options</ContextMenu.Trigger>
      )}
      <ContextMenu.Portal>
        <ContextMenu.Content onFocusOutside={(e) => e.cancel()}>
          <ContextMenu.Item>Rename</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu>
  )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        {mode === 'nested' ? (
          <ContextMenu
            onOpenChange={(open) => events.push(open ? 'outer open' : 'outer close')}
          >
            <ContextMenu.Trigger>{menu}</ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Content>
                <ContextMenu.Item>Share</ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Portal>
          </ContextMenu>
        ) : (
          menu
        )}
        <button type="button" id="outside">
          Other
        </button>
        {mode === 'scroll' && (
          <div id="list" style={{ height: 80, overflow: 'auto' }}>
            <div style={{ height: 450 }}>Other list</div>
          </div>
        )}
      </ThestralUIProvider>
    )
  )
}
