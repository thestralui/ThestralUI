import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createStyledContext,
  createThestralUI,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { Group, createGroupScope } from '@thestralui/ui/components/layout/group/index'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { useTab } from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import {
  ToggleGroup,
  useToggleGroupItem,
} from '@thestralui/ui/components/actions/toggle-group/index'
import { RovingFocusGroup } from 'thestralui/unstyled'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
function wrap(children: React.ReactNode) {
  return (
    <ThestralUIProvider config={config} disableInjectCSS>
      {children}
    </ThestralUIProvider>
  )
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('dynamic scope names stay local to each provider tree', () => {
  const ctx = createStyledContext({ index: -1 }, 'list')
  const create = vi.spyOn(React, 'createContext')
  function Read({ scope }: { scope: string }) {
    return <b>{ctx.useStyledContext(scope).index}</b>
  }
  for (let index = 0; index < 40; index++) {
    const scope = String(index)
    const tree = (
      <ctx.Provider scope={scope} index={index}>
        <ctx.Provider scope="nested" index={0}>
          <Read scope={scope} />
        </ctx.Provider>
      </ctx.Provider>
    )
    expect(renderToString(tree)).toContain('>' + index + '<')
  }
  expect(create).not.toHaveBeenCalled()
})

test('an unscoped trigger submits its named form', () => {
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form scope="settings" onSubmit={submit}>
        <Form.Trigger>Save</Form.Trigger>
      </Form>
    )
  )
  fireEvent.click(view.getByRole('button'))
  expect(submit).toHaveBeenCalledOnce()
})

test('an explicitly scoped custom toggle inherits its group color', () => {
  function Caption() {
    return <span>{useToggleGroupItem().color}</span>
  }
  const view = render(
    wrap(
      <ToggleGroup type="single" __scopeToggleGroup="colors" color="red">
        <ToggleGroup.Item value="one" __scopeToggleGroup="colors">
          <Caption />
        </ToggleGroup.Item>
      </ToggleGroup>
    )
  )
  expect(view.getByRole('button').textContent).toBe('red')
})

test.each([
  ['named', 'single', 'bar'],
  ['named', 'multiple', 'bar'],
  ['plain', 'single', undefined],
  ['plain', 'multiple', undefined],
] as const)(
  '%s %s toggles apply queued presses to the latest selection',
  (_, type, scope) => {
    function Color() {
      return <span>{useToggleGroupItem().color}</span>
    }
    const view = render(
      wrap(
        <ToggleGroup
          type={type}
          __scopeToggleGroup={scope}
          color="red"
          defaultValue={type === 'single' ? 'a' : []}
        >
          <ToggleGroup.Item value="a" __scopeToggleGroup={scope}>
            <Color />
          </ToggleGroup.Item>
          <ToggleGroup.Item value="b">B</ToggleGroup.Item>
        </ToggleGroup>
      )
    )
    const [a, b] = view.getAllByRole('button')
    expect(a.textContent).toBe('red')
    act(() => {
      b.click()
      ;(type === 'single' ? a : b).click()
    })
    expect(b.dataset.state).toBe('off')
    expect(a.dataset.state).toBe(type === 'single' ? 'on' : 'off')
  }
)

test('forced center and explicit outer Group use the matching index path', () => {
  const useScope = createGroupScope()
  function Probe(props: any) {
    return (
      <span
        data-edges={[
          props.borderTopLeftRadius,
          props.borderTopRightRadius,
          props.borderBottomLeftRadius,
          props.borderBottomRightRadius,
        ].join(',')}
      />
    )
  }
  function Tree() {
    const scope = useScope(undefined)
    return (
      <Group orientation="horizontal" {...scope}>
        <Group orientation="vertical">
          <View />
          <Group.Item {...scope}>
            <Probe />
          </Group.Item>
        </Group>
        <Group.Item {...scope} forcePlacement="center">
          <Probe />
        </Group.Item>
      </Group>
    )
  }
  const view = render(wrap(<Tree />))
  expect(
    [...view.container.querySelectorAll('span[data-edges]')].map((el) =>
      el.getAttribute('data-edges')
    )
  ).toEqual([',0,,0', '0,0,0,0'])
})

test('selection keys skip selected and pending requests', () => {
  const change = vi.fn()
  const { result, rerender } = renderHook(
    (selectedValue: string) =>
      useTab({ baseId: 'id', value: 'one', selectedValue, onChange: change }),
    { initialProps: 'one' }
  )
  const key = (key: string) =>
    result.current.tabProps.onKeyDown?.({
      key,
      preventDefault: vi.fn(),
      currentTarget: document.createElement('button'),
    } as any)
  key('Enter')
  expect(change).not.toHaveBeenCalled()
  rerender('two')
  key(' ')
  key('Enter')
  expect(change).toHaveBeenCalledTimes(1)
})

test('roving entry waits for hydration and two queued arrows advance two places', () => {
  vi.useFakeTimers()
  const tree = wrap(
    <RovingFocusGroup>
      <RovingFocusGroup.Item>A</RovingFocusGroup.Item>
      <RovingFocusGroup.Item>B</RovingFocusGroup.Item>
      <RovingFocusGroup.Item>C</RovingFocusGroup.Item>
    </RovingFocusGroup>
  )
  expect.soft(renderToString(tree)).not.toContain('tabindex="0"')
  const view = render(tree)
  const first = view.getByText('A')
  act(() => {
    first.focus()
  })
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  act(() => vi.runOnlyPendingTimers())
  expect.soft(document.activeElement).toBe(view.getByText('C'))
})

test.each(['scoped', 'plain', 'group only', 'root only'])(
  '%s Tabs track replacement, reorder, focus and removal of selected controls',
  async (kind) => {
    const observed = new Set<Element>()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        nodes = new Set<Element>()
        observe(el: Element) {
          this.nodes.add(el)
          observed.add(el)
        }
        unobserve(el: Element) {
          observed.delete(el)
        }
        disconnect() {
          this.nodes.forEach((el) => observed.delete(el))
        }
      }
    )
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(
      function (this: HTMLElement) {
        return this.closest('[role="tablist"]')?.querySelector('[role="tab"]') === this
          ? 0
          : 50
      }
    )
    const changed = vi.fn()
    const useGroupScope = createGroupScope()
    function Tree({
      items,
      host,
      selected,
    }: {
      items: string[]
      host: 'button' | 'div'
      selected: string
    }) {
      const group = useGroupScope(undefined)
      return (
        <Tabs
          __scopeTabs={kind === 'scoped' || kind === 'root only' ? 'editor' : undefined}
          value={selected}
        >
          <Tabs.List {...(kind === 'scoped' || kind === 'group only' ? group : {})}>
            {items.map((item) => (
              <Tabs.Tab render={host} key={item} value={item} onInteraction={changed}>
                {item}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Content value="a">
            <input />
          </Tabs.Content>
          <Tabs.Content value="b">Two</Tabs.Content>
        </Tabs>
      )
    }
    const tree = (items: string[], host: 'button' | 'div', selected = 'a') =>
      wrap(<Tree {...{ items, host, selected }} />)
    const view = render(tree(['a', 'b'], 'button'))
    const initial = view.getAllByRole('tab')[0]
    expect.soft(observed.has(initial)).toBe(true)
    view.rerender(tree(['a', 'b'], 'div'))
    expect.soft(observed.has(initial)).toBe(false)
    expect.soft(observed.has(view.getAllByRole('tab')[0])).toBe(true)
    view.rerender(tree(['b', 'a'], 'div'))
    await act(async () => {})
    expect
      .soft(changed)
      .toHaveBeenLastCalledWith('select', expect.objectContaining({ x: 50 }))
    act(() => view.getByRole('textbox').focus())
    view.rerender(tree(['b', 'a'], 'div', 'b'))
    expect.soft(document.activeElement).toBe(view.getAllByRole('tab')[0])
    changed.mockClear()
    view.rerender(tree(['a'], 'div', 'b'))
    expect.soft(changed).toHaveBeenCalledWith('select', null)
  }
)

test('a tab reports focus before measurement and clears hover on removal', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  const interaction = vi.fn()
  const view = render(
    wrap(
      <Tabs activationMode="manual" defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">First</Tabs.Tab>
          <Tabs.Tab value="b" ref={(node) => node?.focus()} onInteraction={interaction}>
            Second
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
    )
  )
  const tab = view.getByRole('tab', { name: 'Second' })
  expect(document.activeElement).toBe(tab)
  expect(interaction).toHaveBeenCalledWith('focus', expect.any(Object))
  fireEvent.mouseEnter(tab)
  expect(interaction).toHaveBeenCalledWith('hover', expect.any(Object))
  view.unmount()
  expect(interaction).toHaveBeenCalledWith('hover', null)
})
