import { Anchor } from '../../code/ui/thestralui/src/views/Anchor'
import { Fieldset } from '../../code/ui/thestralui/src/views/Fieldset'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { createPortal, flushSync } from 'react-dom'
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

export function layout() {
  render(
    <View
      render={<button type="button" />}
      width={86}
      {...{ onLayout: () => log.push('layout') }}
    >
      Check
    </View>
  )
}

export function presses() {
  render(
    <>
      <Anchor id="link" onPress={report('link')}>
        Visit
      </Anchor>
      <Fieldset id="group" onPress={report('group')}>
        Details
      </Fieldset>
      <View
        id="key"
        onPress={report('activate')}
        onPressIn={report('down')}
        onPressOut={report('up')}
      >
        Save
      </View>
      <View id="only" onLongPress={report('hold')}>
        Options
      </View>
      <span id="caption">Select</span>
      <View id="named" aria-labelledby="caption" onPress={report('named')} />
      <View id="slot" asChild onPress={report('slot')}>
        <div role="button">Open</div>
      </View>
      {(['checkbox', 'radio', 'switch'] as const).map((role) => (
        <View
          id={role}
          key={role}
          role={role}
          aria-checked={false}
          onPress={report(role)}
        >
          {role}
        </View>
      ))}
      <View
        id="editor"
        render={<div contentEditable suppressContentEditableWarning />}
        onPress={report('editor')}
      >
        Edit
      </View>
    </>
  )
}

export function nested() {
  render(
    <View id="row" onPress={report('row')}>
      <button type="button" id="action" onClick={report('action')}>
        Save
      </button>
      {createPortal(
        <button type="button" id="portal" onClick={report('portal')}>
          More
        </button>,
        document.body
      )}
    </View>
  )
}
