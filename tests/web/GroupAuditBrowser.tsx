import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { Button } from 'thestralui/button'
import { Collapsible } from '@thestralui/ui/components/data-display/collapsible/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Text, ThestralUIProvider } from 'thestralui/styling'
import { Group } from '@thestralui/ui/components/layout/group/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { ResponsiveGrid } from '@thestralui/ui/components/layout/stack/index'
import { ToggleGroup } from 'thestralui/toggle-group'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const calls: string[] = []
export function render(
  mode: 'group' | 'grid' | 'template' | 'nested' | 'toggle' | 'plain'
) {
  const cells = ['A', 'B', 'C'].map((title) => (
    <div key={title} style={{ background: '#deedff', padding: 10 }}>
      {title}
    </div>
  ))
  const ui =
    mode === 'group' ? (
      <Group aria-label="Formatting">
        <Group.Item onPress={() => calls.push('item')}>
          <button type="button" onClick={() => calls.push('child')}>
            Bold
          </button>
        </Group.Item>
      </Group>
    ) : mode === 'nested' ? (
      <>
        <Collapsible>
          <Collapsible.Trigger>
            <Button>Expand</Button>
          </Collapsible.Trigger>
        </Collapsible>
        <Accordion type="single">
          <Accordion.Item value="details">
            <Accordion.Trigger>
              <Button>Details</Button>
            </Accordion.Trigger>
          </Accordion.Item>
        </Accordion>
        <Select>
          <Select.Trigger>
            <Button>Choose</Button>
          </Select.Trigger>
        </Select>
        <ToggleGroup type="multiple">
          <ToggleGroup.Item value="dark">
            <Button>Dark</Button>
          </ToggleGroup.Item>
        </ToggleGroup>
        <Collapsible>
          <Collapsible.Trigger asChild>
            <Button>Slotted</Button>
          </Collapsible.Trigger>
        </Collapsible>
      </>
    ) : mode === 'toggle' || mode === 'plain' ? (
      <div id="toolbar" style={{ width: 180 }}>
        <ToggleGroup type="multiple" width="100%">
          <ToggleGroup.Item value="one">
            {mode === 'plain' ? (
              'ExtraordinarilyLongUnbrokenToolbarCaption'
            ) : (
              <Text>ExtraordinarilyLongUnbrokenToolbarCaption</Text>
            )}
          </ToggleGroup.Item>
        </ToggleGroup>
      </div>
    ) : mode === 'grid' ? (
      <ResponsiveGrid asChild minColumnWidth={100} gap={8}>
        <section id="grid">{cells}</section>
      </ResponsiveGrid>
    ) : (
      <ResponsiveGrid id="grid" gridTemplateColumns="100px 1fr" gap={8}>
        {cells}
      </ResponsiveGrid>
    )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div style={{ width: 360, padding: 28 }}>{ui}</div>
      </ThestralUIProvider>
    )
  )
}
