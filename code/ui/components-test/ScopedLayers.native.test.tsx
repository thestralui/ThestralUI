import { render } from '@testing-library/react-native'
import {
  StackZIndexContext,
  StackZIndexRoot,
  useStackedZIndex,
} from '@thestralui/z-index-stack'
import { Activity, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { expect, test } from 'vitest'

function Overlay({
  id,
  offset = true,
  children,
}: {
  id: string
  offset?: true | number
  children?: ReactNode
}) {
  const zIndex = useStackedZIndex({ stackZIndex: offset })
  return (
    <View testID={id} style={{ zIndex }}>
      {children}
    </View>
  )
}
function stack(children: ReactNode) {
  const view = render(<StackZIndexRoot>{children}</StackZIndexRoot>)
  return {
    rank: (id: string) => view.getByTestId(id).props.style.zIndex,
    update: (next: ReactNode) => view.rerender(<StackZIndexRoot>{next}</StackZIndexRoot>),
  }
}
test('automatic siblings mounted together receive distinct slots', () => {
  const { rank } = stack(
    <>
      <Overlay id="first" />
      <Overlay id="last" />
    </>
  )
  expect([rank('first'), rank('last')]).toEqual([5001, 5002])
})
test('high-base ranks participate in subsequent allocations', () => {
  const first = <Overlay id="first" offset={100000} />
  const { update, rank } = stack(<>{first}</>)
  update(
    <>
      {first}
      <Overlay id="second" offset={100000} />
      <Overlay id="third" />
    </>
  )
  expect(rank('second')).toBeGreaterThan(rank('first'))
  expect(rank('third')).toBeGreaterThan(rank('second'))
})

test('an inherited pin is a floor, including for nested and sibling layers', () => {
  const { rank } = stack(
    <StackZIndexContext zIndex={400}>
      <Overlay id="first" />
      <StackZIndexContext>
        <Overlay id="nested" />
      </StackZIndexContext>
      <Overlay id="last" />
    </StackZIndexContext>
  )
  expect(rank('first')).toBe(401)
  expect(rank('nested')).toBeGreaterThan(rank('first'))
  expect(rank('last')).toBeGreaterThan(rank('nested'))
})

test('pin changes leave mounted descendants intact', () => {
  let count = 0
  function Draft() {
    useState(() => ++count)
    return <Overlay id="draft" />
  }
  const branch = (zIndex?: number) => (
    <StackZIndexContext zIndex={zIndex}>
      <Draft />
    </StackZIndexContext>
  )
  const { update, rank } = stack(branch())
  update(branch(400))
  expect(rank('draft')).toBe(401)
  update(branch())
  expect(count).toBe(1)
})
test('a later sibling stays above the earlier branch, even if it gains another child', () => {
  const branch = (sibling: boolean, child: boolean) => (
    <>
      <Overlay id="parent">
        <StackZIndexContext>
          <Overlay id="menu" />
          {child && <Overlay id="nested" />}
        </StackZIndexContext>
      </Overlay>
      {sibling && <Overlay id="last" />}
    </>
  )
  const { update, rank } = stack(branch(false, false))
  update(branch(true, false))
  expect(rank('menu')).toBeGreaterThan(rank('parent'))
  expect(rank('last')).toBeGreaterThan(rank('menu'))
  update(branch(true, true))
  expect(rank('nested')).toBeGreaterThan(rank('menu'))
  expect(rank('last')).toBeGreaterThan(rank('nested'))
})

test('a large parent offset remains below the nested layer in the same commit', () => {
  const { rank } = stack(
    <Overlay id="parent" offset={100000}>
      <StackZIndexContext>
        <Overlay id="child" />
      </StackZIndexContext>
    </Overlay>
  )
  expect(rank('child')).toBeGreaterThan(rank('parent'))
})

test('restoring a high-offset branch preserves parent-before-child order', () => {
  const branch = (visible: boolean) => (
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <Overlay id="parent" offset={100000}>
        <StackZIndexContext>
          <Overlay id="child" />
        </StackZIndexContext>
      </Overlay>
    </Activity>
  )
  const { update, rank } = stack(branch(true))
  update(branch(false))
  update(branch(true))
  expect(rank('child')).toBeGreaterThan(rank('parent'))
})
test('an overlay reopened after an active sibling takes a fresh higher rank', () => {
  const branch = (visible: boolean, other: boolean) => (
    <>
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <Overlay id="first" />
      </Activity>
      {other && <Overlay id="second" />}
    </>
  )
  const { update, rank } = stack(branch(true, false))
  update(branch(false, true))
  update(branch(true, true))
  expect(rank('first')).toBeGreaterThan(rank('second'))
})
