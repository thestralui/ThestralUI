import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { createContext, useContext } from 'react'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig())
const Source = createContext('outer')
function Editor() {
  return <input data-testid="field" aria-label={useContext(Source)} />
}
const scene = (active: boolean) => (
  <ThestralUIProvider config={config}>
    <AdaptParent scope="edit" open>
      <Adapt when={active}>
        <aside>
          <Adapt.Contents />
        </aside>
      </Adapt>
      <Source value="local">
        <AdaptPortalContents>
          <Editor />
        </AdaptPortalContents>
      </Source>
    </AdaptParent>
  </ThestralUIProvider>
)
test('adapted children retain a provider between the owner and source slot', () => {
  const page = render(scene(true))
  expect(page.getByTestId('field').getAttribute('aria-label')).toBe('local')
})
test('adapting an open editor preserves its host, draft and selection', () => {
  const page = render(scene(false))
  const editor = page.getByTestId('field') as HTMLInputElement
  editor.focus()
  editor.value = 'draft'
  editor.setSelectionRange(1, 4)
  page.rerender(scene(true))
  expect(page.container.querySelector('aside input')).toBe(editor)
  expect(editor.value).toBe('draft')
  expect(document.activeElement).toBe(editor)
  expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 4])
})
