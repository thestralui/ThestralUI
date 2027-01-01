import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { Component, useState, type ReactNode } from 'react'
import { Field } from 'thestralui/field'
import { Form } from 'thestralui/form'
import { RichTextEditor, RichTextViewer } from 'thestralui/rich-text'
import { RichTextViewer as Viewer } from 'thestralui/rich-text/viewer'
import { afterEach, expect, test, vi } from 'vitest'
import { wrap } from './controlFixture'

// The editing engine scrolls the caret into view after formatting. jsdom
// provides DOM ranges without their two layout methods.
const layout = {
  getClientRects: () => [],
  getBoundingClientRect: () => new DOMRect(),
}
for (const [name, value] of Object.entries(layout)) {
  if (!(name in Range.prototype))
    Object.defineProperty(Range.prototype, name, { value, configurable: true })
}
afterEach(cleanup)

const hostile =
  '<html><script>alert(1)</script><svg><script>bad</script></svg>' +
  '<h2 style="color:red" onmouseover="bad()">Title</h2>' +
  '<style>p {display:none}</style><p onclick="bad()"><strong>Safe</strong> ' +
  '<a href="jav&#x61;script:bad()">A</a><a href="data:text/html,evil">B</a>' +
  '<a href="//example.invalid">C</a><img src="https://example.invalid/image" onerror="bad()">' +
  '<a target="_blank" href="https://example.org/?x=1&amp;y=2">Good</a></p></html>'
const cleaned =
  '<h2>Title</h2><p><b>Safe</b> ABC<a href="https://example.org/?x=1&amp;y=2">Good</a></p>'

test('renders only supported text and links from hostile markup in either viewer', () => {
  for (const Component of [RichTextViewer, Viewer]) {
    const view = render(wrap(<Component label="Note" value={hostile} direction="rtl" />))
    expect(view.getByRole('heading', { name: 'Title' })).toBeVisible()
    expect(view.getAllByRole('link')).toHaveLength(1)
    expect(view.getByRole('link')).toHaveAttribute('href', 'https://example.org/?x=1&y=2')
    expect(
      view.container.querySelector('img,script,svg,[onclick],[onmouseover]')
    ).toBeNull()
    expect(view.container.textContent).not.toMatch(/bad|display:none|alert/)
    view.unmount()
  }
})

test('submits one cleaned HTML value, excluding disabled and empty required fields', async () => {
  const submit = vi.fn()
  const change = vi.fn()
  const scene = (required: boolean) =>
    wrap(
      <Form onSubmit={submit}>
        <Field name="note">
          <Field.Item>
            <Field.Label>Memo</Field.Label>
            <RichTextEditor
              name="inner"
              label="Memo"
              defaultValue={hostile}
              readOnly
              onValueChange={change}
            />
            <Field.Description>Team only</Field.Description>
          </Field.Item>
        </Field>
        <Field name="disabled" disabled>
          <RichTextEditor label="Hidden" defaultValue="<p>hidden</p>" />
        </Field>
        {required && (
          <Field name="required">
            <RichTextEditor required label="Required" defaultValue="<p><br></p>" />
            <Field.Error />
          </Field>
        )}
      </Form>
    )
  const view = render(scene(true))
  const memo = await view.findByRole('textbox', { name: 'Memo' }, { timeout: 5000 })
  await waitFor(() => expect(memo).toHaveTextContent('Safe'))
  expect(memo).toHaveAttribute('aria-readonly', 'true')
  expect(memo).toHaveAccessibleDescription('Team only')
  expect(view.queryByRole('button', { name: 'Bold' })).toBeEnabled()
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).not.toHaveBeenCalled()
  await waitFor(() =>
    expect(view.getByRole('textbox', { name: 'Required' })).toHaveAttribute(
      'aria-invalid',
      'true'
    )
  )
  view.rerender(scene(false))
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith({ note: cleaned }, expect.anything())
  expect(change).not.toHaveBeenCalled()
})

test('handles owner refusal and accepted undo and redo in the real editor', async () => {
  const request = vi.fn()
  function Note({ locked }: { locked: boolean }) {
    // The engine serializes a bare inline value inside a paragraph.
    const [html, setHtml] = useState('Note')
    return (
      <RichTextEditor
        label="Body"
        value={html}
        onValueChange={(next) => {
          request(next)
          if (!locked) setHtml(next)
        }}
      />
    )
  }
  const view = render(wrap(<Note locked />))
  const editor = await view.findByRole('textbox', { name: 'Body' })
  await waitFor(() => expect(editor).toHaveTextContent('Note'))
  act(() => editor.focus())
  fireEvent.keyDown(editor, { key: '1', code: 'Digit1', altKey: true, ctrlKey: true })
  await waitFor(() => expect(request).toHaveBeenCalledWith('<h1>Note</h1>'))
  await waitFor(() => expect(editor.querySelector('p')).toHaveTextContent('Note'))
  expect(request).toHaveBeenCalledTimes(1)
  expect(view.getByRole('button', { name: 'Undo' })).toBeDisabled()
  view.rerender(wrap(<Note locked={false} />))
  fireEvent.click(view.getByRole('button', { name: 'Heading 2' }))
  await waitFor(() => expect(editor.querySelector('h2')).toHaveTextContent('Note'))
  fireEvent.click(view.getByRole('button', { name: 'Undo' }))
  await waitFor(() => expect(editor.querySelector('p')).toHaveTextContent('Note'))
  fireEvent.keyDown(editor, { key: 'z', shiftKey: true, metaKey: true })
  await waitFor(() => expect(editor.querySelector('h2')).toHaveTextContent('Note'))
})

test('pastes cleaned HTML through the editing engine and preserves only permitted protocols', async () => {
  class Transfer {
    types: string[] = []
    files: File[] = []
    items: DataTransferItem[] = []
    private data = new Map<string, string>()
    getData(type: string) {
      return this.data.get(type) ?? ''
    }
    setData(type: string, value: string) {
      this.data.set(type, value)
      this.types.push(type)
    }
  }
  class Paste extends Event {
    clipboardData: Transfer
    constructor(
      name: string,
      init: EventInit & { clipboardData: Transfer } = { clipboardData: new Transfer() }
    ) {
      super(name, init)
      this.clipboardData = init.clipboardData
    }
  }
  vi.stubGlobal('DataTransfer', Transfer)
  vi.stubGlobal('ClipboardEvent', Paste)
  const changed = vi.fn()
  try {
    const view = render(wrap(<RichTextEditor label="Paste" onValueChange={changed} />))
    const editor = await view.findByRole('textbox', { name: 'Paste' })
    act(() => editor.focus())
    const data = new Transfer()
    data.setData('text/plain', 'Keep this link')
    data.setData(
      'text/html',
      '<html>\n<p onclick="bad()"><em style="color:red">Keep</em> ' +
        '<a href="java&#x0a;script:bad()">this</a> ' +
        '<a href="mailto:team@example.com" onclick="bad()">link</a>' +
        '<script>bad()</script><img src="https://example.invalid/picture" onerror="bad()"></p>\n</html>'
    )
    fireEvent(
      editor,
      new Paste('paste', { bubbles: true, cancelable: true, clipboardData: data })
    )
    await waitFor(() =>
      expect(changed).toHaveBeenCalledWith(
        '<p><i>Keep</i> this <a href="mailto:team@example.com">link</a></p>'
      )
    )
    expect(editor.querySelectorAll('a')).toHaveLength(1)
    expect(editor.querySelector('img,script,[onclick],[onerror]')).toBeNull()
    expect(editor).toHaveTextContent('Keep this link')
  } finally {
    vi.unstubAllGlobals()
  }
})

const scriptLink = ['javascript', 'alert(1)'].join(':')

test('links only to explicit http, https, mailto and tel addresses', () => {
  const links = [
    'http://example.org',
    'https://example.org',
    'mailto:person@example.org',
    'tel:+1234',
    'file:///tmp/x',
    scriptLink,
    'vbscript:bad',
    'https:bad',
    '//example.org',
    '/relative',
    'data:text/html,bad',
  ]
  const html = links.map((url) => '<a href="' + url + '">Visit</a>').join(' ')
  const view = render(wrap(<Viewer label="Links" value={html} />))
  expect(view.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
    links.slice(0, 4)
  )
})

test('keeps the RTL placeholder outside the document in both looks', async () => {
  for (const native of [false, true]) {
    const scene = (value: string) =>
      wrap(
        <RichTextEditor
          native={native}
          direction="rtl"
          label="ملاحظات"
          placeholder="Write a note"
          value={value}
        />
      )
    const view = render(scene(''))
    const editor = await view.findByRole('textbox', { name: 'ملاحظات' })
    expect(editor).toHaveAttribute('dir', 'rtl')
    expect(editor).toHaveAttribute('aria-placeholder', 'Write a note')
    expect(view.getByText('Write a note')).toBeVisible()
    expect(editor).not.toHaveTextContent('Write a note')
    view.rerender(scene('<p>موعد</p>'))
    await waitFor(() => expect(editor).toHaveTextContent('موعد'))
    expect(view.queryByText('Write a note')).toBeNull()
    view.rerender(scene(''))
    expect(view.getByText('Write a note')).toBeVisible()
    view.unmount()
  }
})

test('validates link input and keeps the accepted document when editing is locked', async () => {
  const change = vi.fn()
  const scene = (readOnly: boolean) =>
    wrap(
      <RichTextEditor
        label="Source"
        placeholder={readOnly ? 'Locked' : 'Start'}
        onValueChange={change}
        readOnly={readOnly}
      />
    )
  const view = render(scene(false))
  const editor = await view.findByRole('textbox', { name: 'Source' })
  act(() => editor.focus())
  fireEvent.keyDown(editor, { key: 'k', ctrlKey: true })
  const url = await view.findByRole('textbox', { name: 'Link address' })
  fireEvent.change(url, { target: { value: scriptLink } })
  fireEvent.click(view.getByRole('button', { name: 'Apply link' }))
  expect(url).toHaveAttribute('aria-invalid', 'true')
  expect(change).not.toHaveBeenCalled()
  fireEvent.change(url, { target: { value: 'https://example.org' } })
  fireEvent.keyDown(url, { key: 'Enter' })
  await waitFor(() =>
    expect(editor.querySelector('a')).toHaveAttribute('href', 'https://example.org')
  )
  expect(change).toHaveBeenCalledTimes(1)
  view.rerender(scene(true))
  expect(view.queryByRole('button', { name: 'Link' })).toBeNull()
  await waitFor(() =>
    expect(view.getByRole('textbox', { name: 'Source' })).toHaveTextContent(
      'https://example.org'
    )
  )
  expect(view.getByRole('textbox', { name: 'Source' })).toHaveAttribute(
    'contenteditable',
    'false'
  )
})

test('renders the viewer without the optional package and explains how to enable editing', async () => {
  const load = vi.fn(() => {
    throw new Error('package missing')
  })
  vi.doMock('react-native-enriched-html', load)
  class Boundary extends Component<{ children: ReactNode }, { message?: string }> {
    state: { message?: string } = {}
    static getDerivedStateFromError(error: Error) {
      return { message: error.message }
    }
    render() {
      return this.state.message ?? this.props.children
    }
  }
  try {
    const view = render(
      wrap(
        <Boundary>
          <Viewer label="Preview" value="<p>Just text</p>" />
        </Boundary>
      ),
      { onCaughtError: () => {} }
    )
    expect(view.getByText('Just text')).toBeVisible()
    expect(load).not.toHaveBeenCalled()
    view.rerender(
      wrap(
        <Boundary>
          <RichTextEditor label="Body" />
        </Boundary>
      )
    )
    expect(
      await view.findByText(/Install react-native-enriched-html@1.3.1/)
    ).toBeVisible()
    expect(load).toHaveBeenCalled()
  } finally {
    vi.doUnmock('react-native-enriched-html')
  }
})

test('announces active formats and applies list and quote shortcuts to the current paragraph', async () => {
  const view = render(
    wrap(<RichTextEditor label="Minutes" defaultValue="<p>Notes</p>" />)
  )
  const editor = await view.findByRole('textbox', { name: 'Minutes' })
  await waitFor(() => expect(editor).toHaveTextContent('Notes'))
  // jsdom focuses the editable root without placing a caret in the paragraph.
  // Let the editor accept the selection before applying inline formats.
  act(() => {
    editor.focus()
    window.getSelection()?.collapse(editor.querySelector('p')!.firstChild, 0)
    document.dispatchEvent(new Event('selectionchange'))
  })
  for (const [name, key, shiftKey] of [
    ['Bold', 'b', false],
    ['Italic', 'i', false],
    ['Underline', 'u', false],
    ['Strikethrough', 'X', true],
    ['Inline code', 'C', true],
  ] as const) {
    const button = view.getByRole('button', { name })
    fireEvent.keyDown(editor, { key, shiftKey, ctrlKey: true })
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'))
    if (name === 'Inline code') {
      fireEvent.keyDown(editor, { key: 'k', ctrlKey: true })
      expect(view.queryByRole('textbox', { name: 'Link address' })).toBeNull()
    }
    fireEvent.click(button)
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'))
  }
  for (const [code, key, tag] of [
    ['Digit7', '&', 'ol'],
    ['Digit8', '*', 'ul'],
    ['Period', '>', 'blockquote'],
  ] as const) {
    fireEvent.keyDown(editor, { code, key, shiftKey: true, ctrlKey: true })
    await waitFor(() => expect(editor.querySelector(tag)).toHaveTextContent('Notes'))
    fireEvent.keyDown(editor, { code, key, shiftKey: true, ctrlKey: true })
    await waitFor(() => expect(editor.querySelector(tag)).toBeNull())
  }
})
