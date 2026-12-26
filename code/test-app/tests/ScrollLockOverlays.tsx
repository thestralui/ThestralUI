import { Adapt } from '@thestralui/adapt'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Popover } from '@thestralui/popover'
import { Select } from '@thestralui/select'
import { Sheet } from '@thestralui/sheet'
import { Tooltip } from '@thestralui/tooltip'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))

export type Surface = 'tooltip' | 'responsive' | 'adapted' | 'select'

export function render(surface: Surface, enabled: boolean, alwaysDisabled = false) {
  const sheet = (
    <Adapt when>
      <Sheet snapPoints={[50]}>
        <Sheet.Container id="adapted-panel">
          <Adapt.Contents />
        </Sheet.Container>
      </Sheet>
    </Adapt>
  )

  let content
  if (surface === 'select') {
    content = (
      <Select open disablePreventBodyScroll={!enabled}>
        <Select.Trigger aria-label="Pick a color">
          <Select.Value />
        </Select.Trigger>
        {sheet}
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="blue">
              <Select.ItemText>Blue</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    )
  } else if (surface === 'tooltip') {
    content = (
      <Tooltip open>
        <Tooltip.Trigger asChild>
          <button type="button">Preview</button>
        </Tooltip.Trigger>
        <Tooltip.Content enableRemoveScroll={enabled}>Help</Tooltip.Content>
      </Tooltip>
    )
  } else {
    content = (
      <Popover open native={surface === 'responsive'}>
        <Popover.Trigger asChild>
          <button type="button">Options</button>
        </Popover.Trigger>
        {surface === 'adapted' && sheet}
        <Popover.Content
          enableRemoveScroll={enabled}
          alwaysDisable={{ 'remove-scroll': alwaysDisabled }}
        >
          <button id="action" type="button">
            Apply
          </button>
        </Popover.Content>
      </Popover>
    )
  }
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {content}
      </ThestralUIProvider>
    )
  )
}
