import React from 'react'
import type { Ref as ReactRef } from 'react'
import { describe, expect, expectTypeOf, test } from 'vitest'

import type {
  FlatStyleValue,
  GetProps,
  StaticStyleInput,
  WithDeclaredVariants,
} from '@thestralui/ui/styling/types/types'
import { styled, type StyledOptions } from '@thestralui/ui/styling/styled'
import { getExpandedShorthand } from '@thestralui/ui/styling/getExpandedShorthands'
import { createStyledContext } from '@thestralui/ui/styling/createStyledContext'
import { Text } from '@thestralui/ui/styling/Text'
import { View } from '@thestralui/ui/styling/View'

// Parameters<T> alone would test only the last overload. Supplying one type
// argument to createStyledContext selects three signatures, and two selects two.
type Calls<T> = T extends {
  (...args: infer A): unknown
  (...args: infer B): unknown
  (...args: infer C): unknown
}
  ? A | B | C
  : never

type HasStringIndex<T> = string extends keyof T ? true : false

// the public prop type of a keyed variant or consumed context key: the exact
// branch keys widened with the conditional flat forms (clause strings and
// flat objects). definition-side types (defaultVariants) keep the bare key
// unions
type Cond<T> = FlatStyleValue<T> | undefined

type ButtonProps = {
  label?: string
  disabled?: boolean
  className?: string
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(() => null)

const buttonVariants = {
  tone: {
    neutral: {
      opacity: 0.8,
    },
    active: 'opacity-100',
  },
  emphasis: {
    low: {
      scale: 0.95,
    },
    high: 'scale-100',
  },
} as const

type ButtonStyledOptions = StyledOptions<typeof Button, {}, typeof buttonVariants>

describe('styled v3 overloads', () => {
  test('displayName is a styled option and name remains an instance prop', () => {
    const Frame = styled(View, {
      displayName: 'Frame',
    })

    type Props = GetProps<typeof Frame>
    type HasDisplayNameProp = 'displayName' extends keyof Props ? true : false

    expectTypeOf<HasDisplayNameProp>().toEqualTypeOf<false>()
    expectTypeOf<Props['name']>().toMatchTypeOf<string | undefined>()
  })

  test('custom component inference survives options plus static config', () => {
    const ObjectFirst = styled(
      Button,
      {
        variants: buttonVariants,
        defaultVariants: {
          tone: 'neutral',
          emphasis: 'low',
        },
      } as const,
      {
        acceptsClassName: true,
      }
    )

    type ObjectProps = GetProps<typeof ObjectFirst>

    expectTypeOf<ObjectProps['label']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<ObjectProps['disabled']>().toEqualTypeOf<boolean | undefined>()
    expectTypeOf<ObjectProps['ref']>().toEqualTypeOf<
      ReactRef<HTMLButtonElement> | undefined
    >()
    expectTypeOf<ObjectProps['tone']>().toEqualTypeOf<Cond<'neutral' | 'active'>>()
    expectTypeOf<ObjectProps['emphasis']>().toEqualTypeOf<Cond<'low' | 'high'>>()
    expectTypeOf<HasStringIndex<ObjectProps>>().toEqualTypeOf<false>()
  })

  test('defaultVariants reject invalid values and keys', () => {
    const validDefaults = {
      variants: buttonVariants,
      defaultVariants: {
        tone: 'neutral',
      },
    } as const satisfies ButtonStyledOptions

    styled(Button, validDefaults)

    type Defaults = NonNullable<ButtonStyledOptions['defaultVariants']>
    expectTypeOf<'missing'>().not.toExtend<Defaults['tone']>()
    expectTypeOf<Defaults>().not.toHaveProperty('intent')
  })

  test('options accept own variant and consumed context defaults only', () => {
    type DefaultsContextProps = {
      density?: 'compact' | 'spacious'
      unconsumed?: boolean
    }
    const DefaultsContext = createStyledContext<DefaultsContextProps>()
    const ownVariants = {
      tone: {
        quiet: {
          opacity: 0.5,
        },
        strong: {
          opacity: 1,
        },
      },
    } as const
    type Options = StyledOptions<
      typeof View,
      {},
      typeof ownVariants,
      typeof DefaultsContext,
      'density'
    >

    const validOptions = {
      context: DefaultsContext,
      contextProps: ['density'],
      variants: ownVariants,
      tone: 'quiet',
      density: 'compact',
    } as const satisfies Options
    const ObjectFirst = styled(View, validOptions)

    type ObjectProps = GetProps<typeof ObjectFirst>
    expectTypeOf<ObjectProps['tone']>().toEqualTypeOf<Cond<'quiet' | 'strong'>>()
    expectTypeOf<ObjectProps['density']>().toEqualTypeOf<Cond<'compact' | 'spacious'>>()
    expectTypeOf<HasStringIndex<Options>>().toEqualTypeOf<false>()
    expectTypeOf<HasStringIndex<ObjectProps>>().toEqualTypeOf<false>()

    expectTypeOf<'missing'>().not.toExtend<Options['tone']>()
    expectTypeOf<'dense'>().not.toExtend<Options['density']>()
    expectTypeOf<Options>().not.toHaveProperty('unconsumed')
    expectTypeOf<Options>().not.toHaveProperty('unknownDefault')

    type DirectOptions = NonNullable<
      Parameters<typeof styled<typeof View, {}, typeof ownVariants>>[1]
    >
    expectTypeOf<'missing'>().not.toExtend<DirectOptions['tone']>()
    expectTypeOf<DirectOptions>().not.toHaveProperty('unknownDefault')
  })

  test('baseClassName metadata is still typed static style input', () => {
    const Child = styled(Button, {
      variants: buttonVariants,
    } as const)

    expectTypeOf(Child.staticConfig.baseClassName).toEqualTypeOf<
      StaticStyleInput | undefined
    >()
    expect(Child.staticConfig.baseClassName).toBe(undefined)
  })

  test('core styled() has no class-first overload', () => {
    // the class-string base belongs to @thestralui/tailwind's styled(), which reaches this
    // implementation through createFrontendStyled
    type Args = Calls<typeof styled>
    expectTypeOf<[typeof View, 'p-4']>().not.toExtend<Args>()
    expectTypeOf<
      [typeof View, 'p-4', { variants: typeof buttonVariants }]
    >().not.toExtend<Args>()
  })

  test('a nullish longhand can return its configured shorthand value', () => {
    const value = getExpandedShorthand('padding', { padding: null, p: 8 })
    expectTypeOf<number>().toExtend<typeof value>()
    expectTypeOf<undefined>().toExtend<typeof value>()
    const direct = getExpandedShorthand('padding', { padding: 8, p: 'other' })
    expectTypeOf(direct).toEqualTypeOf<number>()
  })

  test('named variants and axes keep their branch names and conditional forms', () => {
    const Frame = styled(View, {
      variants: {
        variant: { filled: {}, outlined: {} },
        orientation: { horizontal: {}, vertical: {} },
      } as const,
    })

    const Control: WithDeclaredVariants<typeof Frame, 'orientation' | 'variant'> = Frame
    type Props = GetProps<typeof Control>
    expectTypeOf<'filled'>().toExtend<Props['variant']>()
    expectTypeOf<'outlined hover:filled'>().toExtend<Props['variant']>()
    expectTypeOf<'missing'>().not.toExtend<Props['variant']>()
    expectTypeOf<'horizontal'>().toExtend<Props['orientation']>()
    expectTypeOf<{ default: 'vertical'; hover: 'horizontal' }>().toExtend<
      Props['orientation']
    >()
    expectTypeOf<'diagonal'>().not.toExtend<Props['orientation']>()
  })

  test('unknown variant props are rejected', () => {
    const Frame = styled(Button, {
      variants: buttonVariants,
    } as const)

    type Props = GetProps<typeof Frame>
    expectTypeOf<Props>().not.toHaveProperty('intent')
  })

  test('plain receivers keep their own child contract when styled', () => {
    type RenderChild = (open: boolean) => React.ReactNode
    const Receiver = ({ children }: { children: RenderChild }) => children(true)
    const Trigger = styled(Receiver, {})
    const Frame = styled(Button, {})

    expectTypeOf<GetProps<typeof Trigger>['children']>().toEqualTypeOf<RenderChild>()
    expectTypeOf<GetProps<typeof Frame>['children']>().toEqualTypeOf<React.ReactNode>()
  })

  test('a parent typed as a union of components keeps each member option', () => {
    // a platform-selected export: the web view or a native passthrough
    const Passthrough = ({ children }: { children: React.ReactNode }) => children
    const Parent = View as typeof View | typeof Passthrough
    const Frame = styled(Parent, { name: 'UnionFrame', padding: 4 })
    expectTypeOf(Frame).not.toBeAny()
  })

  test('third advanced static config is preserved', () => {
    const Advanced = styled(
      View,
      {
        variants: {
          tone: {
            quiet: 'opacity-50',
          },
        },
      } as const,
      {
        neverFlatten: 'jsx',
      } as const
    )

    type Props = GetProps<typeof Advanced>
    expectTypeOf<Props['tone']>().toEqualTypeOf<Cond<'quiet'>>()
  })

  test('static class strings are typed as static style input leaves only', () => {
    const leaf: StaticStyleInput = 'opacity-100'
    expectTypeOf(leaf).toEqualTypeOf<StaticStyleInput>()

    styled(View, {
      variants: {
        tone: {
          quiet: leaf,
        },
      },
    } as const)
  })

  test('context keys without defaults are typed consumed props for compounds', () => {
    type FrameContextProps = {
      tone?: 'critical' | 'neutral'
      density?: 'compact' | 'spacious'
    }
    type OneKeyContextProps = {
      tone?: 'critical' | 'neutral'
    }
    type RequiredToneContextProps = {
      tone: 'critical' | 'neutral'
    }
    type RequiredUndefinedToneContextProps = {
      tone: 'critical' | 'neutral' | undefined
    }
    const FrameContext = createStyledContext<FrameContextProps>()
    type Defaults = Calls<typeof createStyledContext<FrameContextProps>>
    type Keyed = Calls<typeof createStyledContext<FrameContextProps, 'tone'>>
    type Full = { tone: 'critical'; density: 'compact' }
    // Verify the overloads admit the corresponding valid calls as well.
    expectTypeOf<[Full]>().toExtend<Defaults>()
    expectTypeOf<[undefined, { keys: ['tone'] }]>().toExtend<Keyed>()
    expectTypeOf<[undefined, { namespace: 'missing-keys' }]>().not.toExtend<Keyed>()
    expectTypeOf<[{ tone: 'critical' }]>().not.toExtend<Defaults>()
    expectTypeOf<[Full, { keys: ['tone'] }]>().not.toExtend<Defaults>()
    expectTypeOf<[Full, { keys: [] }]>().not.toExtend<Defaults>()
    const PresentUndefinedContext = createStyledContext<OneKeyContextProps>({
      tone: undefined,
    })
    expectTypeOf<[{ tone: undefined }]>().not.toExtend<
      Calls<typeof createStyledContext<RequiredToneContextProps>>
    >()
    const RequiredUndefinedContext =
      createStyledContext<RequiredUndefinedToneContextProps>({
        tone: undefined,
      })
    const EmptyDefaultContext = createStyledContext<FrameContextProps>({})
    expectTypeOf<[{}, { keys: ['tone'] }]>().not.toExtend<Defaults>()
    const EmptyDefaultKeyedContext = createStyledContext<FrameContextProps, 'tone'>(
      {},
      {
        keys: ['tone'],
      }
    )
    const PartialDefaultContext = createStyledContext<FrameContextProps, 'tone'>(
      {
        tone: 'critical',
      },
      {
        keys: ['tone'],
      }
    )
    const FullDefaultKeyedContext = createStyledContext<FrameContextProps, 'tone'>(
      {
        tone: 'critical',
        density: 'compact',
      },
      {
        keys: ['tone'],
      }
    )
    const frameVariants = {
      state: {
        active: {},
        selected: {},
      },
    } as const
    type FrameOptions = StyledOptions<
      typeof View,
      {},
      typeof frameVariants,
      typeof FrameContext,
      'tone' | 'density'
    >

    const validOptions = {
      context: FrameContext,
      contextProps: ['tone', 'density'],
      variants: frameVariants,
    } as const satisfies FrameOptions

    const Frame = styled(View, validOptions)
    type Props = GetProps<typeof Frame>

    expectTypeOf<Props['tone']>().toEqualTypeOf<Cond<'critical' | 'neutral'>>()
    expectTypeOf<Props['density']>().toEqualTypeOf<Cond<'compact' | 'spacious'>>()
    expectTypeOf<Props['state']>().toEqualTypeOf<Cond<'active' | 'selected'>>()
    expectTypeOf<HasStringIndex<Props>>().toEqualTypeOf<false>()

    const ContextOnly = styled(View, {
      context: FrameContext,
    } as const)
    type ContextOnlyProps = GetProps<typeof ContextOnly>
    expectTypeOf<HasStringIndex<ContextOnlyProps>>().toEqualTypeOf<false>()
    expectTypeOf<ContextOnlyProps>().not.toHaveProperty('tone')

    const DefaultContext = createStyledContext({
      mode: 'on' as 'on' | 'off',
    })
    const DefaultContextFrame = styled(View, {
      context: DefaultContext,
    } as const)
    type DefaultContextProps = GetProps<typeof DefaultContextFrame>
    expectTypeOf<DefaultContextProps['mode']>().toEqualTypeOf<Cond<'on' | 'off'>>()

    const EmptyDefaultFrame = styled(View, {
      context: EmptyDefaultContext,
    } as const)
    type EmptyDefaultProps = GetProps<typeof EmptyDefaultFrame>
    expectTypeOf<EmptyDefaultProps>().not.toHaveProperty('tone')

    const PresentUndefinedFrame = styled(View, {
      context: PresentUndefinedContext,
    } as const)
    type PresentUndefinedProps = GetProps<typeof PresentUndefinedFrame>
    expectTypeOf<PresentUndefinedProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral'>
    >()
    // any string passes now (the clause-string arm), so the negative is a
    // non-string payload
    expectTypeOf<123>().not.toExtend<PresentUndefinedProps['tone']>()

    const RequiredUndefinedFrame = styled(View, {
      context: RequiredUndefinedContext,
    } as const)
    type RequiredUndefinedProps = GetProps<typeof RequiredUndefinedFrame>
    expectTypeOf<RequiredUndefinedProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral'>
    >()

    const EmptyDefaultKeyedFrame = styled(View, {
      context: EmptyDefaultKeyedContext,
    } as const)
    type EmptyDefaultKeyedProps = GetProps<typeof EmptyDefaultKeyedFrame>
    expectTypeOf<EmptyDefaultKeyedProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral'>
    >()

    const FullDefaultKeyedFrame = styled(View, {
      context: FullDefaultKeyedContext,
    } as const)
    type FullDefaultKeyedProps = GetProps<typeof FullDefaultKeyedFrame>
    expectTypeOf<FullDefaultKeyedProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral'>
    >()
    expectTypeOf<FullDefaultKeyedProps>().not.toHaveProperty('density')

    const PartialDefaultFrame = styled(View, {
      context: PartialDefaultContext,
    } as const)
    type PartialDefaultProps = GetProps<typeof PartialDefaultFrame>
    expectTypeOf<PartialDefaultProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral'>
    >()
    expectTypeOf<PartialDefaultProps>().not.toHaveProperty('density')

    const AnyContext = createStyledContext<any>()
    const AnyContextFrame = styled(View, {
      context: AnyContext,
    } as const)
    type AnyContextProps = GetProps<typeof AnyContextFrame>
    expectTypeOf<HasStringIndex<AnyContextProps>>().toEqualTypeOf<false>()
    expectTypeOf<AnyContextProps>().not.toHaveProperty('anything')

    const Parent = styled(View, {
      variants: {
        tone: {
          critical: {},
          neutral: {},
        },
      },
    } as const)

    const OverlapChild = styled(Parent, {
      variants: {
        tone: {
          success: {},
        },
      },
    } as const)
    type OverlapProps = GetProps<typeof OverlapChild>
    expectTypeOf<OverlapProps['tone']>().toEqualTypeOf<
      Cond<'critical' | 'neutral' | 'success'>
    >()

    const Child = styled(Parent, {
      context: FrameContext,
      contextProps: ['density'],
      variants: frameVariants,
    } as const)
    type ChildProps = GetProps<typeof Child>
    expectTypeOf<ChildProps['tone']>().toEqualTypeOf<Cond<'critical' | 'neutral'>>()
    expectTypeOf<ChildProps['density']>().toEqualTypeOf<Cond<'compact' | 'spacious'>>()
    expectTypeOf<ChildProps['state']>().toEqualTypeOf<Cond<'active' | 'selected'>>()
  })

  test('context keys already accepted by a parent stay on one prop path', () => {
    const TextContext = createStyledContext({
      size: '4' as '4' | '5',
      color: undefined as string | undefined,
      tone: 'neutral' as 'neutral' | 'critical',
    })
    const ContextText = styled(Text, {
      context: TextContext,
      variants: {
        plain: {
          false: {},
        },
      },
    } as const)
    const ContextTextChild = styled(ContextText, {
      context: TextContext,
      variants: {
        size: {
          4: { fontSize: '4' },
          5: { fontSize: '5' },
        },
      },
    } as const)

    type Props = GetProps<typeof ContextTextChild>
    expectTypeOf<'4'>().toMatchTypeOf<Props['size']>()
    expectTypeOf<string | undefined>().toMatchTypeOf<Props['color']>()
    expectTypeOf<Props['tone']>().toEqualTypeOf<Cond<'neutral' | 'critical'>>()
    expectTypeOf<HasStringIndex<Props>>().toEqualTypeOf<false>()
  })
})
