import { Card } from '@thestralui/ui/components/surfaces/card/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { CardInteraction } from 'thestralui/glass/native'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: (boolean | string)[] = []
export function render(drag = false) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {drag ? (
          <>
            <CardInteraction value="station" onDragChange={(value) => events.push(value)}>
              Station
            </CardInteraction>
            <CardInteraction onDrop={(value) => events.push(value)}>
              Places
            </CardInteraction>
          </>
        ) : (
          <div style={{ position: 'relative', width: 260 }}>
            <Card>
              <Card.Header id="header" height={48} backgroundColor="background">
                Documents
              </Card.Header>
              <Card.Footer id="footer" height={48} backgroundColor="background">
                Details
              </Card.Footer>
            </Card>
            <div
              id="chrome"
              style={{
                position: 'absolute',
                inset: '4px 0',
                zIndex: 1,
                color: 'white',
                background: '#234f7d',
              }}
            >
              Navigation
            </div>
          </div>
        )}
      </ThestralUIProvider>
    )
  )
}
