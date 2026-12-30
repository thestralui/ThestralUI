import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
export function render(open: boolean, unmount = false, nested = false) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <button type="button" id="before">
          Before
        </button>
        <div style={{ height: 240, width: 360, position: 'relative' }}>
          <Sheet
            open={open}
            modal={nested}
            unmountChildrenWhenHidden={unmount}
            onOpenChange={(value: boolean) => {
              if (!value) events.push('outer')
            }}
          >
            <Sheet.Background backgroundColor="background" />
            <Sheet.Container>
              <button type="button" id="inside">
                Inside
              </button>
              {nested && (
                <Sheet
                  open
                  modal
                  onOpenChange={(value: boolean) => {
                    if (!value) events.push('inner')
                  }}
                >
                  <Sheet.Container>
                    <button type="button" id="nested">
                      Nested
                    </button>
                  </Sheet.Container>
                </Sheet>
              )}
            </Sheet.Container>
          </Sheet>
        </div>
        <button type="button" id="after">
          After
        </button>
      </ThestralUIProvider>
    )
  )
}
