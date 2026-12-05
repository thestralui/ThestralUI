// Styled Button = @thestralui/ui's button behavior and parts + the default v2-look
// skin, assembled here in `thestralui`. @thestralui/ui deliberately ships no Button of
// its own: no two buttons are alike, so it exposes `useButton` and the frame,
// text, and icon parts and lets a skin decide the rest. This is the single skin
// definition — `thestralui` exports it as the default `Button`, and the shadcn
// registry item is generated from this exact file.
import {
  ButtonFrame as ButtonBehaviorFrame,
  ButtonIcon as ButtonBehaviorIcon,
  ButtonText as ButtonBehaviorText,
  type ButtonBehaviorProps,
  type ButtonIconProps as ButtonBehaviorIconProps,
  useButton,
} from '@thestralui/button'
import {
  type ComponentSize,
  createStyledContext,
  createStyledHOC,
  type GetProps,
  resolveSizing,
  type ResolvedSizing,
  type SizingEnv,
  styled,
  Theme,
  type ThemeProps,
  withStaticProperties,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { textParentInlineProps } from '@thestralui/text'
import type React from 'react'

export type ButtonSize = ComponentSize | boolean

const ButtonContext = createStyledContext<
  { size?: ButtonSize } & Pick<ButtonBehaviorProps, 'color' | 'fontWeight'>
>({ size: 'md', color: undefined, fontWeight: undefined })

// icon/px lookups outside the size variants: false opts out of the size
// styles, so those paths read the default rung instead. undefined when
// neither the size nor the default rung resolves.
const buttonSizing = (
  size: ButtonSize | undefined,
  env?: SizingEnv
): ResolvedSizing | undefined => resolveSizing(size, env) ?? resolveSizing(undefined, env)

const buttonIconSize = (size?: ButtonSize) => buttonSizing(size)?.icon ?? 16

const getButtonFrameSize = styled.dynamic<ButtonSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const borderedHeight = sizing.height + 2
  return {
    paddingInline: sizing.paddingInline,
    paddingBlock: sizing.paddingBlock,
    borderRadius: sizing.radius,
    gap: sizing.gap,
    // keep text buttons at the same outer height as circular buttons: the
    // text's line box plus vertical padding, plus the frame's 1px border
    ...(process.env.THESTRALUI_TARGET === 'native' && nativeControlTarget.minimumFrame),
    minHeight:
      process.env.THESTRALUI_TARGET === 'native'
        ? Math.max(nativeControlTarget.minimum, borderedHeight)
        : borderedHeight,
    // `size` is a control preset, not square geometry. keep the frame's width
    // content-driven even if an outer styled layer also recognizes `size` as
    // the generic width/height shorthand.
    width: 'auto',
  }
})

const getButtonTextSize = styled.dynamic<ButtonSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  return {
    fontSize: sizing.fontSize,
    lineHeight: sizing.lineHeight,
  }
})

const ButtonFrameBase = styled(ButtonBehaviorFrame, {
  context: ButtonContext,
  displayName: 'ButtonFrame',
  className: 'tm-button',
  backgroundColor: 'background hover:background-hover press:background-press',
  // flat by default, the way current libraries draw a button (shadcn's
  // default variant has no border): the fill carries it, and the outlined
  // variant adds the border back. the transparent border keeps the 1px every
  // height below accounts for, so the variants line up
  borderColor: 'transparent',
  borderStyle: 'solid',
  borderWidth: 1,
  cursor: 'web:pointer',
  opacity: 'press:0.7 disabled:1',
  outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
  outlineStyle: 'focus-visible:solid',
  outlineWidth: 'focus-visible:2px',
  variants: {
    size: getButtonFrameSize,

    circular: styled.dynamic<boolean>(),

    disabled: {
      true: {
        color: 'placeholder-color',
        borderColor: 'border-color-disabled',
        borderStyle: 'dashed',
      },
    },

    variant: {
      outlined: {
        backgroundColor: 'transparent',
        borderColor: 'border-color disabled:border-color-disabled',
        opacity: 'disabled:1',
      },
      soft: {
        backgroundColor: 'background disabled:background/45',
        borderColor: 'border-color disabled:border-color-disabled',
        opacity: 'disabled:1',
        fontWeight: '400',
      },
      quiet: {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
      },
    },
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

export const ButtonFrame = ButtonFrameBase.resolve((props, env) => {
  if (!props.circular) return
  const sizing = buttonSizing(props.size as ButtonSize, env)
  if (!sizing) return
  // the control height plus the frame's 1px border on each side
  const borderedHeight = sizing.height + 2
  const side =
    process.env.THESTRALUI_TARGET === 'native'
      ? Math.max(nativeControlTarget.minimum, borderedHeight)
      : borderedHeight
  return {
    borderRadius: 1000,
    paddingHorizontal: 0,
    height: side,
    maxHeight: side,
    maxWidth: side,
    minWidth: side,
    width: side,
  }
})

export const ButtonText = styled(ButtonBehaviorText, {
  context: ButtonContext,
  displayName: 'ButtonText',
  color: 'color',
  fontWeight: '600',
  userSelect: 'none',
  variants: {
    size: getButtonTextSize,
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

export const ButtonIcon = ({
  size,
  ...props
}: ButtonBehaviorIconProps): React.JSX.Element => {
  const context = ButtonContext.useStyledContext()
  return <ButtonBehaviorIcon {...props} size={size ?? buttonIconSize(context?.size)} />
}

const ButtonComponent = createStyledHOC(
  ButtonFrame,
  function Button(
    props: ButtonBehaviorProps & { size?: ButtonSize; theme?: ThemeProps['name'] },
    ref
  ) {
    const context = ButtonContext.useStyledContext()
    const { props: buttonProps } = useButton(props, {
      Text: ButtonText,
      iconSize: buttonIconSize(props.size ?? context?.size ?? 'md'),
    })
    return (
      <Theme name="level2">
        <ButtonFrame ref={ref} {...buttonProps} />
      </Theme>
    )
  },
  { staticConfig: { inlineProps: textParentInlineProps } }
)

export const Button = withStaticProperties(ButtonComponent, {
  Frame: ButtonFrame,
  Icon: ButtonIcon,
  Text: ButtonText,
})

export type ButtonProps = GetProps<typeof ButtonComponent>
