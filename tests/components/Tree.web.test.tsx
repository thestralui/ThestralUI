import '@testing-library/jest-dom'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import type { ReactNode } from 'react'
import { Field, Form } from 'thestralui'
import { createThestralUI, MessageProvider, ThestralUIProvider } from 'thestralui/styling'
import { Tree, type TreeNode } from 'thestralui/tree'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
const nodes: TreeNode[] = [
  {
    id: 'work',
    label: 'Work',
    children: [
      { id: 'drafts', label: 'Drafts' },
      { id: 'locked', label: 'Locked', disabled: true },
      { id: 'photos', label: 'Photos' },
    ],
  },
  { id: 'home', label: 'Home' },
]
afterEach(cleanup)

test('validates one ordered value and submits selected children even when collapsed', () => {
  const submit = vi.fn()
  const change = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="folders">
          <Field.Item>
            <Field.Label>Folders</Field.Label>
            <Tree
              name="inner"
              label="Folders"
              nodes={nodes}
              required
              multiple
              onValueChange={change}
            />
            <Field.Error />
          </Field.Item>
        </Field>
        <Field name="saved">
          <Tree label="Saved" nodes={nodes} readOnly defaultValue="home" />
        </Field>
        <Field name="unused" disabled>
          <Tree label="Unused" nodes={nodes} required />
        </Field>
      </Form>
    )
  )
  const form = view.container.querySelector('form')!
  const tree = within(view.getByRole('tree', { name: 'Folders' }))
  const work = tree.getByRole('treeitem', { name: 'Work' })
  fireEvent.submit(form)
  expect(submit).not.toHaveBeenCalled()
  expect(work).toHaveFocus()
  fireEvent.keyDown(work, { key: 'ArrowRight' })
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(tree.getByRole('treeitem', { name: 'Photos' }))
  fireEvent.click(tree.getByRole('treeitem', { name: 'Locked' }))
  fireEvent.click(tree.getByRole('treeitem', { name: 'Drafts' }))
  expect(change).toHaveBeenCalledTimes(2)
  expect(change).toHaveBeenLastCalledWith(['photos', 'drafts'])
  act(() => work.focus())
  fireEvent.keyDown(work, { key: 'ArrowLeft' })
  expect(tree.queryByRole('treeitem', { name: 'Photos' })).toBeNull()
  expect(work).toHaveAttribute('aria-selected', 'false')
  fireEvent.submit(form)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { folders: ['photos', 'drafts'], saved: 'home' },
    expect.anything()
  )
})

test('keeps the accepted single ID and expansion when both proposals are refused', () => {
  const change = vi.fn()
  const expand = vi.fn()
  const submit = vi.fn()
  const view = render(
    wrap(
      <Form onSubmit={submit}>
        <Field name="destination">
          <Tree
            native={['web']}
            label="Destination"
            nodes={nodes}
            value="home"
            expanded={[]}
            onValueChange={change}
            onExpandedChange={expand}
          />
        </Field>
      </Form>
    )
  )
  const work = view.getByRole('treeitem', { name: 'Work' })
  act(() => work.focus())
  fireEvent.keyDown(work, { key: 'ArrowRight' })
  fireEvent.keyDown(work, { key: 'Enter' })
  expect(expand).toHaveBeenCalledExactlyOnceWith(['work'])
  expect(change).toHaveBeenCalledExactlyOnceWith('work')
  expect(work).toHaveAttribute('aria-expanded', 'false')
  expect(view.getByRole('treeitem', { name: 'Home' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { destination: 'home' },
    expect.anything()
  )
})

test('allows RTL traversal in a read-only tree and restores focus after an owner collapse', () => {
  const change = vi.fn()
  const scene = (expanded: string[]) =>
    wrap(
      <Tree
        label="Folders"
        nodes={nodes}
        expanded={expanded}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        readOnly
        onValueChange={change}
      />
    )
  const view = render(scene(['work']))
  const work = view.getByRole('treeitem', { name: 'Work' })
  act(() => work.focus())
  fireEvent.keyDown(work, { key: 'ArrowLeft' })
  const drafts = view.getByRole('treeitem', { name: 'Drafts' })
  expect(drafts).toHaveFocus()
  fireEvent.keyDown(drafts, { key: ' ' })
  expect(change).not.toHaveBeenCalled()
  view.rerender(scene([]))
  expect(work).toHaveFocus()
  expect(work).toHaveAttribute('aria-expanded', 'false')
})

test('ignores a late child while its branch is closed and keeps siblings usable after failure', () => {
  const retry = vi.fn()
  const change = vi.fn()
  const scene = (branch: TreeNode, expanded: string[]) =>
    wrap(
      <Tree
        label="Files"
        testID="files"
        nodes={[branch, nodes[1]]}
        expanded={expanded}
        onRetry={retry}
        onValueChange={change}
      />
    )
  const view = render(scene({ id: 'work', label: 'Work', loading: true }, ['work']))
  view.rerender(scene(nodes[0], []))
  expect(view.queryByRole('treeitem', { name: 'Drafts' })).toBeNull()
  view.rerender(scene({ id: 'work', label: 'Work', error: 'Offline' }, ['work']))
  fireEvent.click(view.getByTestId('files-retry-work'))
  expect(retry).toHaveBeenCalledExactlyOnceWith('work')
  fireEvent.click(view.getByRole('treeitem', { name: 'Home' }))
  expect(change).toHaveBeenCalledExactlyOnceWith('home')
})

test('prioritizes whole-tree errors and keeps accepted IDs through loading and empty results', () => {
  const submit = vi.fn()
  const scene = (loading: boolean, error?: string) =>
    wrap(
      <MessageProvider
        messages={{ 'kit.empty': 'Aucun dossier', 'kit.loading': 'Chargement' }}
      >
        <Form onSubmit={submit}>
          <Field name="folders">
            <Tree
              label="Dossiers"
              multiple
              defaultValue={['a', 'a', 'b']}
              nodes={[]}
              loading={loading}
              error={error}
            />
          </Field>
        </Form>
      </MessageProvider>
    )
  const view = render(scene(true, 'Hors ligne'))
  expect(view.getAllByText('Hors ligne').length).toBeGreaterThan(0)
  expect(view.queryByText('Chargement')).toBeNull()
  view.rerender(scene(true))
  expect(view.getAllByText('Chargement').length).toBeGreaterThan(0)
  view.rerender(scene(false))
  expect(view.getAllByText('Aucun dossier').length).toBeGreaterThan(0)
  fireEvent.submit(view.container.querySelector('form')!)
  expect(submit).toHaveBeenCalledExactlyOnceWith(
    { folders: ['a', 'b'] },
    expect.anything()
  )
})

test('reaches the last of twenty thousand nested nodes without recursing or following a cycle', () => {
  const depth = 20000
  const expanded = Array.from({ length: depth }, (_, index) => String(index))
  const children: TreeNode[] = []
  let branch: TreeNode = { id: expanded[depth - 1], label: 'Last', children }
  for (let i = depth - 2; i >= 0; i--) {
    branch = { id: expanded[i], label: 'Folder ' + i, children: [branch] }
  }
  children.push(branch, { id: '0', label: 'Duplicate' })
  const view = render(
    wrap(<Tree label="Deep tree" nodes={[branch]} defaultExpanded={expanded} />)
  )
  const first = view.getByRole('treeitem', { name: 'Folder 0' })
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'End' })
  const last = view.getByRole('treeitem', { name: 'Last' })
  expect(last).toHaveFocus()
  expect(last).toHaveAttribute('aria-level', String(depth))
  expect(view.getAllByRole('treeitem').length).toBeLessThan(40)
  expect(view.queryByRole('treeitem', { name: 'Duplicate' })).toBeNull()
  fireEvent.keyDown(last, { key: 'Home' })
  expect(view.getByRole('treeitem', { name: 'Folder 0' })).toHaveFocus()
})
