import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Select as StyledSelect } from 'thestralui/select'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
const root = createRoot(document.body.appendChild(document.createElement('div')))
const config = createThestralUI(getDefaultThestralUIConfig('web'))
export const changes: string[] = []
type Mode =
  | 'groups'
  | 'ungrouped'
  | 'disabled'
  | 'empty'
  | 'unlabelled'
  | 'slotted'
  | 'trigger'
  | 'item'
  | 'lazy'
  | 'adapt'
  | 'typeahead'
  | 'anchor'
  | 'active'
export function render(mode: Mode, extra = false) {
  const native = [
    'groups',
    'ungrouped',
    'disabled',
    'empty',
    'unlabelled',
    'slotted',
  ].includes(mode)
  const options = ['red', 'pear', 'plum', ...(extra ? ['orange'] : [])].map((value) => {
    const text = (
      <Select.ItemText>
        {
          (
            {
              red: 'Red Apple',
              pear: 'Green Pear',
              plum: 'Blue Plum',
              orange: 'Orange',
            } as Record<string, string>
          )[value]
        }
      </Select.ItemText>
    )
    return (
      <Select.Item value={value} key={value} height={36} asChild={mode === 'item'}>
        {mode === 'item' ? <div>{text}</div> : text}
      </Select.Item>
    )
  })
  const trigger = <Select.Value placeholder="Pick a fruit" />
  const custom = mode === 'slotted' || mode === 'trigger'
  const content =
    mode === 'groups' ? (
      <>
        <Select.Group>{options.slice(0, 1)}</Select.Group>
        <Select.Group>{options.slice(1)}</Select.Group>
      </>
    ) : mode === 'ungrouped' ? (
      options
    ) : (
      <Select.Group>{options}</Select.Group>
    )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <form>
          <div id="scroller" style={{ height: 370, overflow: 'auto' }}>
            <div style={{ height: 160 }} />
            <Select
              id="fruit"
              name="fruit"
              native={native ? 'web' : false}
              lazyMount={mode === 'lazy'}
              defaultValue={mode === 'empty' ? '' : mode === 'typeahead' ? 'pear' : 'red'}
              onValueChange={(next) => changes.push(String(next))}
            >
              <Select.Trigger
                asChild={custom}
                disabled={mode === 'disabled'}
                width={190}
                aria-label={
                  mode === 'unlabelled' || mode === 'slotted' ? undefined : 'Choose fruit'
                }
              >
                {custom ? <button type="button">{trigger}</button> : trigger}
              </Select.Trigger>
              {mode === 'adapt' && (
                <Adapt when={true}>
                  <Adapt.Contents />
                </Adapt>
              )}
              <Select.Content>
                <Select.Viewport width={190}>{content}</Select.Viewport>
              </Select.Content>
            </Select>
            <div style={{ height: 800 }} />
          </div>
        </form>
      </ThestralUIProvider>
    )
  )
}

export function renderNative(dir: 'ltr' | 'rtl') {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <div dir={dir} style={{ width: 80 }}>
          <StyledSelect native="web" dir={dir} size="xl" defaultValue="a">
            <StyledSelect.Trigger aria-label="Zone">
              <StyledSelect.Value />
            </StyledSelect.Trigger>
            <StyledSelect.Group>
              <StyledSelect.Item value="a">
                <StyledSelect.ItemText>A</StyledSelect.ItemText>
              </StyledSelect.Item>
            </StyledSelect.Group>
          </StyledSelect>
        </div>
      </ThestralUIProvider>
    )
  )
}
