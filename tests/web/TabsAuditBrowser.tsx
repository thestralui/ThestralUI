import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const events: string[] = []
export const positions: { x: number; y: number; width: number; height: number }[] = []
export function render(
  mode:
    | 'link'
    | 'cancel'
    | 'manual'
    | 'deferred'
    | 'measure'
    | 'transform'
    | 'custom'
    | 'mirrored'
    | 'labels'
    | 'arrows'
    | 'rtl',
  disabled = false
) {
  const initial = mode === 'labels' ? 'first tab' : 'first'
  const list = (
    <Tabs.List
      style={{
        position: 'relative',
        alignSelf: 'flex-start',
        ...(mode === 'rtl' && { direction: 'rtl' }),
      }}
    >
      <Tabs.Tab
        id={mode === 'custom' ? 'my-trigger' : undefined}
        value={initial}
        width={90}
      >
        First
      </Tabs.Tab>
      {mode === 'link' ? (
        <Tabs.Tab value="second" asChild>
          <a href="#target">Second</a>
        </Tabs.Tab>
      ) : mode === 'measure' ? (
        <div style={{ position: 'relative', marginLeft: 30 }}>
          <Tabs.Tab
            value="second"
            width={90}
            onInteraction={(type, position) => {
              if (type === 'select' && position) positions.push(position)
            }}
          >
            Second
          </Tabs.Tab>
        </div>
      ) : (
        <Tabs.Tab
          value="second"
          width={90}
          disabled={disabled}
          onInteraction={(type, position) => {
            if (type === 'select' && position) positions.push(position)
          }}
          onPress={(e) => {
            events.push('press')
            if (mode === 'cancel' || mode === 'manual') e.preventDefault()
          }}
        >
          Second
        </Tabs.Tab>
      )}
      <Tabs.Tab value="third" width={90}>
        Third
      </Tabs.Tab>
    </Tabs.List>
  )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Tabs
          {...(mode === 'deferred'
            ? { value: initial }
            : {
                defaultValue:
                  mode === 'measure' || mode === 'transform' ? 'second' : initial,
              })}
          activationMode={
            mode === 'manual' || mode === 'arrows' || mode === 'rtl' || mode === 'link'
              ? 'manual'
              : 'automatic'
          }
          onValueChange={(v) => events.push('select ' + v)}
        >
          {list}
          {mode === 'mirrored' && list}
          <Tabs.Content value={initial} id={mode === 'custom' ? 'my-panel' : undefined}>
            Activity
          </Tabs.Content>
          <Tabs.Content value="second">Billing</Tabs.Content>
          <Tabs.Content value="third">Profile</Tabs.Content>
        </Tabs>
      </ThestralUIProvider>
    )
  )
}

import { useTab } from '@thestralui/ui/components/navigation/tabs/tabs.headless'
function CustomTab() {
  const { tabProps } = useTab({
    baseId: 'manual',
    value: 'messages',
    onChange: () => events.push('selected'),
    disabled: true,
  })
  const { onPress, disabled, ...rest } = tabProps
  return (
    <div {...rest} data-disabled={disabled} onClick={onPress}>
      Messages
    </div>
  )
}
export function disabledCustomTab() {
  flushSync(() =>
    root.render(
      <div role="tablist">
        <CustomTab />
      </div>
    )
  )
}
