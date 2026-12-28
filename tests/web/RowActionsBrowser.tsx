import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { ListItem } from '../../code/ui/thestralui/src/components/ListItem'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { ReactNode } from 'react'
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const log: string[] = []
const report = (name: string) => () => log.push(name)
function render(children: ReactNode) {
  flushSync(() =>
    root.render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)
  )
}

export function narrow() {
  render(
    <div style={{ width: 170 }}>
      <ListItem id="narrow" iconAfter={<span id="arrow">→</span>}>
        {'VeryLongUnbrokenLabel'.repeat(5)}
      </ListItem>
    </div>
  )
}

export function keys() {
  render(
    <ul>
      <ListItem
        checked
        id="listen"
        onPress={report('listen')}
        onKeyDown={(e) => log.push(e.key)}
      >
        Follow
      </ListItem>
      <ListItem checked id="jsx" onPress={report('jsx')} render={<div />}>
        Join
      </ListItem>
      <ListItem
        checked
        id="jsx-listener"
        onKeyDown={(event) => log.push(event.key)}
        onPress={report('jsx-listener')}
        render={<div />}
      >
        Notify
      </ListItem>
      <ListItem checked id="plain" onPress={report('plain')}>
        Leave
      </ListItem>
      <div onKeyDownCapture={(event) => event.preventDefault()}>
        <ListItem checked id="cancel" onPress={report('cancel')}>
          Close
        </ListItem>
      </div>
    </ul>
  )
}

export function semantics() {
  render(
    <ul>
      <span id="external">Card details</span>
      <ListItem id="anchor" render={<a href="#details" />}>
        Details
      </ListItem>
      <ListItem id="button" render={<button type="button" />}>
        Confirm
      </ListItem>
      <ListItem id="choice" checked role="button" onPress={report('choice')}>
        Favorite
      </ListItem>
      <ListItem id="readonly" checked>
        Saved
      </ListItem>
      <ListItem
        id="accessory"
        checked
        onPress={report('choice')}
        iconAfter={<button type="button" aria-label="Help" />}
      >
        Map
      </ListItem>
      <ListItem
        id="named"
        onPress={report('named')}
        render={<div aria-labelledby="external" />}
      >
        Card
      </ListItem>
    </ul>
  )
}

export function hold(id = 'one', replace = false) {
  render(
    <ListItem
      id={id}
      render={replace ? 'div' : 'li'}
      minHeight={50}
      width={300}
      onPress={report('tap')}
      onLongPress={(event) =>
        log.push(id + ':' + (event.currentTarget as unknown as HTMLElement)?.id)
      }
      delayLongPress={125}
    >
      Drag here
    </ListItem>
  )
}
