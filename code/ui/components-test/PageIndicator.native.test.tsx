import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass } from './glassNativeFixture'
import { createRef, useImperativeHandle, useState } from 'react'

test('a controlled scrub reconciles refused pages and drops stale events after a resize', async () => {
  const select = vi.fn()
  const owner = createRef<{ resize(count: number): void; accept(page: number): void }>()
  const scene = await loadGlass(
    { NativePageControl: 'UIPageControl' },
    'light',
    undefined,
    async () => {
      const { PageIndicator } = await import('@thestralui/glass/native')
      function Rail() {
        const [count, setCount] = useState(4)
        const [page, setPage] = useState(1)
        useImperativeHandle(owner, () => ({ resize: setCount, accept: setPage }), [])
        return (
          <PageIndicator
            count={count}
            page={page}
            onPageChange={select}
            accessibilityLabel="Offers"
            direction="rtl"
          />
        )
      }
      return <Rail />
    }
  )
  const host = () => scene.find('UIPageControl')[0]
  const scrub = (page: number, revision: number) =>
    host().props.onPageChange({ nativeEvent: { page, revision } })
  try {
    await act(async () => scrub(3, 1))
    expect(select.mock.calls).toEqual([[3]])
    const refused = host().props
    await act(async () => owner.current!.resize(2))
    await act(async () => {
      scrub(3, 3)
      scrub(0, 2)
    })
    expect(select.mock.calls).toEqual([[3]])
    expect(refused).toMatchObject({ page: 1, selectionRevision: 1 })
    expect(host().props).toMatchObject({ page: 1, selectionRevision: 3 })
    await act(async () => owner.current!.resize(1))
    expect(scene.find('UIPageControl')).toHaveLength(0)
    await act(async () => owner.current!.resize(2))
    await act(async () => scrub(0, 1))
    expect(select.mock.calls).toEqual([[3], [0]])
    expect(host().props).toMatchObject({ page: 1, selectionRevision: 1 })
    await act(async () => owner.current!.accept(0))
    expect(host().props).toMatchObject({ page: 0, selectionRevision: 1 })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('one UIKit page control owns the page, value, direction and change event', async () => {
  const select = vi.fn()
  const scene = await loadGlass(
    { NativePageControl: 'UIPageControl' },
    'light',
    undefined,
    async () => {
      const { PageIndicator } = await import('@thestralui/glass/native')
      return (
        <PageIndicator
          compact
          count={1000}
          page={1400}
          onPageChange={select}
          accessibilityLabel="Photos"
          direction="rtl"
          valueText="1000 / 1000"
          testID="pages"
        />
      )
    }
  )
  try {
    const [host] = scene.find('UIPageControl')
    expect(host.props).toMatchObject({
      compact: true,

      count: 1000,
      page: 999,
      controlID: 'pages',
      direction: 'rtl',
      controlValue: '1000 / 1000',
      controlLabel: 'Photos',
    })
    expect(host.props.controlAccent).toBeUndefined()
    expect(scene.style(host)).toMatchObject({ width: 44, height: 44 })
    await act(async () =>
      host.props.onPageSize({ nativeEvent: { width: 88, height: 44 } })
    )
    expect(scene.style(host)).toMatchObject({ width: 88, height: 44 })
    expect(host.children).toHaveLength(0)
    expect(scene.find('GlassView')).toHaveLength(0)
    await act(async () => host.props.onPageChange({ nativeEvent: { page: 997 } }))
    expect(select).toHaveBeenCalledWith(997)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
