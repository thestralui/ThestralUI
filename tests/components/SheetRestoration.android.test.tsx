import './configure'
import { createRef, useImperativeHandle } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  hasSheetRestoration,
  useHasSheetRestoration,
  useSheetRestoration,
} from '@thestralui/ui/components/overlays/sheet/use-sheet-restoration'

test('the saved draft seeds a sheet once, tracks committed edits and clears on dismissal', async () => {
  const readSheetState = vi.fn(() => '{"sort":"price"}')
  const writeSheetState = vi.fn()
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { readSheetState, writeSheetState } },
  })
  let tree!: ReturnType<typeof create>
  type Draft = { sort: string }
  const editor = createRef<ReturnType<typeof useSheetRestoration<Draft>>>()
  function Editor() {
    const state = useSheetRestoration<Draft>('filters')
    useImperativeHandle(editor, () => state, [state])
    return null
  }
  try {
    await act(async () => {
      tree = create(<Editor />)
    })
    expect(editor.current![0]).toEqual({ sort: 'price' })
    editor.current![1]({ sort: 'rating' })
    await act(async () => tree.update(<Editor />))
    expect(readSheetState).toHaveBeenCalledTimes(1)
    expect(writeSheetState).toHaveBeenLastCalledWith('filters', '{"sort":"rating"}')
    editor.current![1](null)
    expect(writeSheetState).toHaveBeenLastCalledWith('filters', null)
    await act(async () => tree.unmount())
    expect(writeSheetState).toHaveBeenCalledTimes(3)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('unavailable or invalid task data leaves the sheet closed', async () => {
  for (const host of [undefined, { readSheetState: () => 'incomplete' }]) {
    vi.stubGlobal('expo', { modules: { ThestralMaterial: host } })
    let tree!: ReturnType<typeof create>
    function Editor() {
      const [snapshot] = useSheetRestoration('filters')
      expect(snapshot).toBeNull()
      return null
    }
    try {
      await act(async () => {
        tree = create(<Editor />)
      })
      await act(async () => tree.unmount())
    } finally {
      vi.unstubAllGlobals()
    }
  }
})

test('the launch destination can check for a draft without taking ownership or consuming it', () => {
  const writeSheetState = vi.fn()
  const readSheetState = (key: string) => {
    if (key === 'filters') return '{"sort":"price"}'
    if (key === 'invalid') return 'unfinished'
    return null
  }
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { readSheetState, writeSheetState } },
  })
  try {
    expect(hasSheetRestoration('filters')).toBe(true)
    expect(hasSheetRestoration('invalid')).toBe(false)
    expect(hasSheetRestoration('other')).toBe(false)
    expect(hasSheetRestoration('filters')).toBe(true)
    expect(writeSheetState).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the previous activity cannot clear the replacement activity’s open sheet', async () => {
  let activity = 1
  let saved: string | null = 'true'
  const writeSheetState = (_key: string, value: string | null) => {
    saved = value
  }
  const host = {
    readSheetState: () => saved,
    writeSheetState,
    sheetStateOwner: () => activity,
    writeOwnedSheetState: (owner: number, key: string, value: string | null) => {
      if (owner === activity) writeSheetState(key, value)
    },
  }
  vi.stubGlobal('expo', { modules: { ThestralMaterial: host } })
  const editor = createRef<ReturnType<typeof useSheetRestoration<boolean>>>()
  function Sheet() {
    const state = useSheetRestoration<boolean>('location')
    useImperativeHandle(editor, () => state, [state])
    return null
  }
  try {
    let tree!: ReturnType<typeof create>
    await act(async () => {
      tree = create(<Sheet />)
    })
    const previous = editor.current![1]
    activity++
    await act(async () => tree.unmount())
    expect(saved).toBe('true')
    await act(async () => {
      tree = create(<Sheet />)
    })
    expect(editor.current![0]).toBe(true)
    previous(false)
    expect(saved).toBe('true')
    await act(async () => tree.unmount())
    expect(saved).toBeNull()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('navigation observes a restored editor through dismissal without taking ownership', async () => {
  const values = new Map([['filters', 'true']])
  const host = {
    readSheetState: (key: string) => values.get(key),
    writeSheetState: (key: string, value: string | null) => {
      if (value == null) values.delete(key)
      else values.set(key, value)
    },
  }
  vi.stubGlobal('expo', { modules: { ThestralMaterial: host } })
  const editor = createRef<ReturnType<typeof useSheetRestoration<boolean>>>()
  const changes: boolean[] = []
  function Sidebar({ name }: { name: string }) {
    changes.push(useHasSheetRestoration(name))
    return null
  }
  function Editor() {
    const state = useSheetRestoration<boolean>('filters')
    useImperativeHandle(editor, () => state, [state])
    return null
  }
  let tree!: ReturnType<typeof create>
  const scene = (name: string) => (
    <>
      <Sidebar name={name} />
      <Editor />
    </>
  )
  try {
    await act(async () => {
      tree = create(scene('filters'))
    })
    expect(changes).toEqual([true])
    await act(async () => editor.current![1](null))
    await act(async () => editor.current![1](true))
    expect(changes).toEqual([true, false, true])
    await act(async () => tree.update(scene('location')))
    await act(async () => editor.current![1](null))
    expect(changes).toEqual([true, false, true, false])
  } finally {
    await act(async () => tree?.unmount())
    vi.unstubAllGlobals()
  }
})

// Each fixture models a separate activity launch with its own native registry.
vi.mock(
  '../../packages/thestralui/dist/esm/setup/constants/index.native.js',
  async (load) => {
    const actual = await load<typeof import('thestralui/styling')>()
    return {
      ...actual,
      getNativeCapabilities: () => ({
        ...actual.getNativeCapabilities(),
        modules: (globalThis as any).expo?.modules ?? {},
      }),
    }
  }
)
