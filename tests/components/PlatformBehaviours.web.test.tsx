import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  type MessageCatalog,
  MessageProvider,
  ThestralUIProvider,
  useMessages,
} from 'thestralui/styling'
import { CardInteraction, CommandScope } from 'thestralui/glass/native'
import { fireEvent, render, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { UndoHistory } from '@thestralui/ui/behaviors/undo/undoHistory'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a local drag retains its identifier, and external text is ignored', () => {
  const change = vi.fn(),
    drop = vi.fn()
  const values = new Map<string, string>()
  const transfer = {
    get types() {
      return [...values.keys()]
    },
    setData: (type: string, value: string) => values.set(type, value),
    getData: (type: string) => values.get(type) ?? '',
  }
  const screen = render(
    <ThestralUIProvider config={config}>
      <CardInteraction testID="source" value="place" onDragChange={change}>
        Source
      </CardInteraction>
      <CardInteraction testID="target" onDrop={drop}>
        List
      </CardInteraction>
    </ThestralUIProvider>
  )
  const target = screen.getByTestId('target')
  expect(screen.getByTestId('source').draggable).toBe(true)
  expect(target.draggable).toBe(false)
  transfer.setData('text/plain', 'unrelated')
  expect(fireEvent.dragOver(target, { dataTransfer: transfer })).toBe(true)
  fireEvent.drop(target, { dataTransfer: transfer })
  expect(drop).not.toHaveBeenCalled()
  fireEvent.dragStart(screen.getByTestId('source'), { dataTransfer: transfer })
  expect(fireEvent.dragOver(target, { dataTransfer: transfer })).toBe(false)
  fireEvent.drop(target, { dataTransfer: transfer })
  fireEvent.dragEnd(screen.getByTestId('source'))
  expect(drop.mock.calls).toEqual([['place']])
  expect(change.mock.calls).toEqual([[true], [false]])
})

test('keyboard commands preserve text editing and modal focus', () => {
  const run = vi.fn()
  const screen = render(
    <CommandScope commands={[{ id: 'undo', title: 'Undo', key: 'z', onPress: run }]}>
      <input aria-label="Name" />
    </CommandScope>
  )
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'z', metaKey: true })
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })
  expect(run).not.toHaveBeenCalled()
  fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
  expect(run).toHaveBeenCalledOnce()
  screen.rerender(
    <CommandScope commands={[{ id: 'undo', title: 'Undo', key: 'z', onPress: run }]}>
      <div aria-modal="true" />
    </CommandScope>
  )
  fireEvent.keyDown(window, { key: 'z', metaKey: true })
  expect(run).toHaveBeenCalledOnce()
})

test('an app navigation chord reaches the command scope from an editor that stops bubbling', () => {
  const navigate = vi.fn(),
    undo = vi.fn()
  const scene = render(
    <CommandScope
      commands={[
        { id: 'home', key: '1', title: 'Home', onPress: navigate },
        { id: 'undo', key: 'z', title: 'Undo', onPress: undo },
      ]}
    >
      <input aria-label="Search" onKeyDown={(event) => event.stopPropagation()} />
    </CommandScope>
  )
  const field = scene.getByRole('textbox')
  fireEvent.keyDown(field, { key: '1', ctrlKey: true })
  fireEvent.keyDown(field, { key: 'z', ctrlKey: true })
  expect(navigate).toHaveBeenCalledOnce()
  expect(undo).not.toHaveBeenCalled()
})

test('undo restores the preceding list and a new edit clears redo', () => {
  const history = new UndoHistory()
  let location: string
  history.record(
    'Move',
    () => {
      location = 'favourites'
    },
    () => {
      location = 'weekend'
    }
  )
  location = 'weekend'
  history.perform('undo')
  expect(location).toBe('favourites')
  expect(history.availability).toBe(2)
  history.perform('redo')
  expect(location).toBe('weekend')
  history.perform('undo')
  history.record(
    'Remove',
    () => {
      location = 'favourites'
    },
    () => {
      location = ''
    }
  )
  location = ''
  history.perform('redo')
  expect(location).toBe('')
  expect(history.availability).toBe(1)
})

test('the default message catalog includes all three card actions', () => {
  expect(renderHook(useMessages).result.current).toMatchObject({
    'card.move': 'Move',
    'card.cancelMove': 'Cancel move',
    'card.dropHere': 'Drop here',
  })
})

test('keyboard move actions follow the surrounding message catalog', () => {
  const messages = {
    'dialog.close': 'Fermer',
    'card.move': 'Déplacer',
    'card.cancelMove': 'Annuler le déplacement',
    'card.dropHere': 'Déposer ici',
  } satisfies Partial<MessageCatalog>
  const drop = vi.fn()
  const scene = render(
    <ThestralUIProvider config={config}>
      <MessageProvider messages={messages}>
        <CardInteraction value="place">Source</CardInteraction>
        <CardInteraction onDrop={drop}>List</CardInteraction>
      </MessageProvider>
    </ThestralUIProvider>
  )
  fireEvent.click(scene.getByRole('button', { name: /Déplacer.*Source/ }))
  expect(
    scene.getByRole('button', { name: /Annuler le déplacement.*Source/ })
  ).toBeTruthy()
  fireEvent.click(scene.getByRole('button', { name: /Déposer ici.*List/ }))
  expect(drop).toHaveBeenCalledWith('place')
})
