import { createCollection } from '@thestralui/collection'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  ThestralUIProvider,
  type ThestralUIElement,
} from '@thestralui/core'
import { createRef, useImperativeHandle, type Ref } from 'react'
import { spyOn } from '@vitest/spy'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
const [Collection, useItems] = createCollection<ThestralUIElement, { name: string }>(
  'Choices'
)

// Like a React Native Web host, this adapter forwards a host ref but
// consumes unfamiliar attributes before rendering its button.
function Host({ ref }: { ref?: Ref<HTMLButtonElement> }) {
  return (
    <button type="button" ref={ref}>
      Second
    </button>
  )
}

function Items({
  mode,
  ref,
}: {
  mode: 'host' | 'missing' | 'many'
  ref: Ref<ReturnType<typeof useItems>>
}) {
  const get = useItems('choices')
  useImperativeHandle(ref, () => get, [get])
  return (
    <Collection.Slot scope="choices">
      <div>
        <Collection.ItemSlot scope="choices" name="first">
          <button type="button">First</button>
        </Collection.ItemSlot>
        {mode === 'host' && (
          <Collection.ItemSlot scope="choices" name="second">
            <Host />
          </Collection.ItemSlot>
        )}
        {mode === 'missing' && (
          <Collection.ItemSlot scope="choices" name="missing">
            <Missing />
          </Collection.ItemSlot>
        )}
        {mode === 'many' &&
          Array.from({ length: 200 }, (_, i) => (
            <Collection.ItemSlot scope="choices" name={'row' + i} key={i}>
              <button type="button">{i}</button>
            </Collection.ItemSlot>
          ))}
        <Collection.ItemSlot scope="choices" name="last">
          <button type="button">Last</button>
        </Collection.ItemSlot>
      </div>
    </Collection.Slot>
  )
}
function Missing() {
  return null
}

export function order(mode: 'host' | 'missing' | 'many') {
  const get = createRef<ReturnType<typeof useItems>>()
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Collection.Provider scope="choices">
          <Items ref={get} mode={mode} />
        </Collection.Provider>
      </ThestralUIProvider>
    )
  )
  const index = spyOn(Array.prototype, 'indexOf')
  try {
    const names = get.current!().map((item) => item.name)
    const scans = index.mock.calls.filter(([node], i) => {
      const list = index.mock.contexts[i]
      return (
        node instanceof HTMLButtonElement && Array.isArray(list) && list.length === 202
      )
    }).length
    return { names, scans }
  } finally {
    index.mockRestore()
  }
}
