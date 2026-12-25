import { render } from '@testing-library/react-native'
import { StackZIndexRoot, useStackedZIndex } from '@thestralui/z-index-stack'
import { type ReactNode } from 'react'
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
