import { describe, expectTypeOf, test } from 'vitest'

import { createStyledHOC } from '@thestralui/ui/styling/createStyledHOC'
import { styled } from '@thestralui/ui/styling/styled'
import type { ComponentProps, ComponentType, ReactNode, Ref } from 'react'

import type {
  GetProps,
  ThestralUIElement,
  TextStyle,
} from '@thestralui/ui/styling/types/types'
import { View } from '@thestralui/ui/styling/View'

const Frame = styled(View, {
  variants: {
    pinned: {
      true: { backgroundColor: 'red' },
    },
  } as const,
})

describe('createStyledHOC', () => {
  test('frames render nodes while triggers can declare a render callback', () => {
    type RenderChild = (state: { open: boolean }) => ReactNode
    type TriggerProps = { children?: ReactNode | RenderChild }
    const Trigger = createStyledHOC(Frame, (_props: TriggerProps) => null)
    const Restyled = styled(Trigger, {})

    expectTypeOf<GetProps<typeof Frame>['children']>().toEqualTypeOf<ReactNode>()
    expectTypeOf<GetProps<typeof Restyled>['children']>().toEqualTypeOf<
      ReactNode | RenderChild
    >()
  })

  test('generics infer from the component, render props default to its props', () => {
    const Hoc = createStyledHOC(Frame, (props, _ref) => {
      expectTypeOf<boolean | undefined>().toMatchTypeOf<(typeof props)['pinned']>()
      return null
    })

    type Props = GetProps<typeof Hoc>
    expectTypeOf<true>().toMatchTypeOf<Props['pinned']>()
  })

  test('the render ref parameter accepts a required React ref annotation', () => {
    const Hoc = createStyledHOC(Frame, (props, ref: Ref<ThestralUIElement>) => {
      expectTypeOf(ref).toEqualTypeOf<Ref<ThestralUIElement>>()
      return null
    })
    expectTypeOf<true>().toMatchTypeOf<GetProps<typeof Hoc>['pinned']>()
  })

  test('annotating the render props param merges custom props over the component', () => {
    type ExtraProps = { intent?: 'danger' | 'safe' }

    const Hoc = createStyledHOC(Frame, (props: ExtraProps) => {
      expectTypeOf(props.intent).toEqualTypeOf<'danger' | 'safe' | undefined>()
      return null
    })

    type Props = GetProps<typeof Hoc>
    expectTypeOf<'danger'>().toMatchTypeOf<Props['intent']>()
    // wrapped component props still pass through
    expectTypeOf<true>().toMatchTypeOf<Props['pinned']>()
    expectTypeOf<'nope'>().not.toExtend<Props['intent']>()
  })

  test('custom props survive re-styling the HOC', () => {
    type ExtraProps = { intent?: 'danger' | 'safe' }

    const Hoc = createStyledHOC(Frame, (_props: ExtraProps) => null)
    const Restyled = styled(Hoc, { backgroundColor: 'blue' })

    type Props = GetProps<typeof Restyled>
    expectTypeOf<'safe'>().toMatchTypeOf<Props['intent']>()
  })

  test('a receiver with conditional text styles keeps its props when wrapped', () => {
    type TextReceiverProps = TextStyle & { controlSize?: 'sm' | 'md' }
    const Hoc = createStyledHOC(Frame, (_props: TextReceiverProps) => null)
    const Restyled = styled(Hoc, {})

    expectTypeOf<GetProps<typeof Hoc>['fontStyle']>().toEqualTypeOf<
      TextStyle['fontStyle']
    >()
    expectTypeOf<GetProps<typeof Restyled>['controlSize']>().toEqualTypeOf<
      'sm' | 'md' | undefined
    >()
    expectTypeOf<true>().toMatchTypeOf<GetProps<typeof Restyled>['pinned']>()
  })

  test('a generic receiver retains its own component props', () => {
    function wrap<C extends ComponentType<any>>(Component: C) {
      const Styled = styled(Component as ComponentType<any>, {})
      type ReceiverProps = { src?: string } & Omit<ComponentProps<C>, 'src'>
      return createStyledHOC(Styled, (_props: ReceiverProps) => null)
    }

    const Receiver = wrap((_props: { src?: number; cache?: 'memory' }) => null)
    expectTypeOf<GetProps<typeof Receiver>['src']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<GetProps<typeof Receiver>['cache']>().toEqualTypeOf<
      'memory' | undefined
    >()
  })

  test('options are the third argument', () => {
    createStyledHOC(Frame, (_props) => null, { disableTheme: true })
    createStyledHOC(Frame, (_props) => null, {
      staticConfig: { memo: true },
    })
  })
})
