'use client'

import { useControlSize } from '../../../styling/media/use-control-size'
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
} from './index'
import {
  type ComponentSize,
  type FlatStyleValue,
  type WithDeclaredVariants,
  type GetProps,
  type ThemeProps,
} from '../../../styling/types/types'
import { createStyledContext } from '../../../styling/createStyledContext'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { resolveSizing, type SizingEnv } from '../../../styling/resolveSizing'
import { type ResolvedSizing } from '@thestralui/core/style/expand/sizing'
import { styled } from '../../../styling/styled'
import { Theme } from '../../../styling/theme/Theme'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { GlassButton as DeviceButton } from './glass-button'
import { type GlassButtonProps } from '../../surfaces/glass/glass.types'
import { nativeControlTarget } from '../../native-control-target'
import { textParentInlineProps } from '../../typography/text'
import { isValidElement } from 'react'

// Only the native skin delegates to the system button.
const GlassButton = process.env.THESTRALUI_TARGET === 'native' ? DeviceButton : undefined

export type ButtonSize = ComponentSize | boolean

const buttonMetrics = { lineWidth: 1, circularRadius: 1000 } as const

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
  const borderedHeight = sizing.height + 2 * buttonMetrics.lineWidth
  return {
    // Narrow native titles need room for joining scripts when the last
    // letter takes its final form. Browser labels can wrap inside the inset.
    paddingInline: !isWeb && env.largeText ? 0 : sizing.paddingInline,
    paddingBlock: sizing.paddingBlock,
    borderRadius: sizing.radius,
    gap: sizing.gap,
    // keep text buttons at the same outer height as circular buttons: the
    // text's line box plus vertical padding, plus the frame's 1px border
    ...(GlassButton && nativeControlTarget.minimumFrame),
    minHeight: GlassButton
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

const borderedVariant = {
  ...(isWeb && { outlineOffset: 'dark:focus-visible:1px' as const }),
  borderColor: 'border-color disabled:border-color-disabled',
  opacity: 'disabled:1',
} as const

const drawnVariants = {
  filled: {},
  tinted: { backgroundColor: 'background/45' },
  bordered: { backgroundColor: 'transparent', borderColor: 'border-color' },
  plain: { backgroundColor: 'transparent' },
  text: { backgroundColor: 'transparent' },
  destructive: {
    backgroundColor: 'red-600 hover:red-700 press:red-800',
    color: 'white',
    opacity: 'press:1',
  },
  glass: GlassButton
    ? {}
    : ({ backgroundColor: 'background/45', backdropFilter: 'blur(12px)' } as const),
  outlined: {
    backgroundColor: 'transparent',
    ...borderedVariant,
  },
  soft: {
    backgroundColor: 'background disabled:background/45',
    ...borderedVariant,
    fontWeight: '400',
  },
  quiet: {
    backgroundColor: 'transparent',
    borderColor: 'transparent disabled:transparent',
    borderStyle: 'solid disabled:solid',
  },
} as const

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
  borderWidth: buttonMetrics.lineWidth,
  cursor: 'web:pointer',
  // The light tint ramp already stops at the AA limit on press.
  // Fading the whole button into the page breaks that pairing.
  opacity: isWeb ? 'press:1 dark:press:0.7 disabled:1' : 'press:0.7 disabled:1',
  // In a reversed light theme the usual ring is too pale for the page.
  // On ordinary light buttons these two tokens have the same value.
  outlineColor: isWeb
    ? 'focus-visible:color-mix(in srgb, outline-color 17%, border-color-disabled) dark:focus-visible:outline-color disabled:border-color-disabled'
    : 'focus-visible:outline-color disabled:border-color-disabled',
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

    variant: drawnVariants,
  } as const,
  defaultVariants: {
    size: 'md',
  },
})

export const ButtonFrame: WithDeclaredVariants<typeof ButtonFrameBase, 'variant'> =
  ButtonFrameBase.resolve((props, env) => {
    if (!props.circular) return
    const sizing = buttonSizing(props.size as ButtonSize, env)
    if (!sizing) return
    // the control height plus the frame's 1px border on each side
    const borderedHeight = sizing.height + 2 * buttonMetrics.lineWidth
    const side = GlassButton
      ? Math.max(nativeControlTarget.minimum, borderedHeight)
      : borderedHeight
    return {
      borderRadius: buttonMetrics.circularRadius,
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

const buttonVariants = {
  filled: 'filled',
  tinted: 'tinted',
  soft: 'tinted',
  bordered: 'bordered',
  outlined: 'bordered',
  quiet: 'plain',
  text: 'plain',
  plain: 'plain',
  destructive: 'destructive',
  glass: 'glass',
} as const

function buttonSymbol(icon: ButtonBehaviorProps['icon']) {
  const name =
    typeof icon === 'string'
      ? icon
      : isValidElement<{ systemImage?: string; name?: string }>(icon)
        ? (icon.props.systemImage ?? icon.props.name)
        : undefined
  if (!name) return
  switch (name) {
    case 'check':
      return 'checkmark'
    case 'close':
      return 'xmark'
    case 'more':
      return 'ellipsis'
    case 'left':
    case 'right':
    case 'up':
    case 'down':
      return 'chevron.' + name
    default:
      return name
  }
}

type ButtonOptions = ButtonBehaviorProps & {
  size?: FlatStyleValue<ButtonSize>
  theme?: ThemeProps['name']
}

const ButtonComponent = createStyledHOC(
  ButtonFrame,
  function Button(props: ButtonOptions, ref) {
    const context = ButtonContext.useStyledContext()
    const preset = useControlSize(
      props.size ?? context?.size,
      useThemeScheme(),
      isAndroid
    ) as ButtonSize
    const button = useButton(props, {
      Text: ButtonText,
      // Give a lone title the available width. An intrinsic-width text node
      // can wrap again after the platform shapes or transforms the label.
      textProps:
        !props.icon && !props.iconAfter && typeof props.children === 'string'
          ? { flexGrow: 1, textAlign: 'center' }
          : undefined,
      iconSize: buttonIconSize(preset),
    })
    // Build-time targeting removes this branch from the package. The platform
    // export also protects copied skins built without a ThestralUI target.
    if (GlassButton && process.env.THESTRALUI_TARGET !== 'web' && button.isNative) {
      const frame: GetProps<typeof ButtonFrame> = button.props
      const { icon, iconAfter, iconSize, scaleIcon } = props
      const {
        variant,
        circular,
        asChild,
        onLongPress,
        onPressIn,
        onPressOut,
        onClick,
        onPress,
        ...rest
      } = frame
      // useButton also supplies a disabled HTML button when no render was authored.
      delete rest.render
      const image = props.systemImage ?? buttonSymbol(icon ?? iconAfter)
      const configuration =
        typeof variant === 'string' && Object.hasOwn(buttonVariants, variant)
          ? buttonVariants[variant as keyof typeof buttonVariants]
          : undefined
      const controlSize =
        preset === 'xs' || preset === 'sm' || preset === 'lg' || preset === 'xl'
          ? preset
          : 'md'
      if (process.env.NODE_ENV !== 'production') {
        if ((icon || iconAfter) && (!image || (icon && iconAfter)))
          console.warn(
            'A native Button uses one system symbol. Use systemImage to map a custom icon. Unmapped icons use the button label.'
          )
        if (asChild || props.render || onLongPress || onPressIn || onPressOut || onClick)
          console.warn(
            'A native Button owns its view and press gesture. Use onPress for activation.'
          )
        if (
          frame.backgroundColor ||
          frame.borderColor ||
          props.textProps ||
          props.color ||
          props.fontSize ||
          props.fontWeight ||
          'bg' in frame
        )
          console.warn(
            'A native Button uses the platform appearance. Use variant and size, or set native={false} for custom styling.'
          )
        if (typeof preset === 'string' && preset !== controlSize)
          console.warn('A native Button uses the medium preset for custom size names.')
        if (variant != null && !configuration)
          console.warn(
            'A native Button uses the filled style for custom or conditional variants.'
          )
      }
      return (
        <GlassButton
          {...(rest as GlassButtonProps)}
          ref={ref}
          buttonVariant={configuration ?? 'filled'}
          size={controlSize}
          maxWidth="100%"
          shape={circular ? 'circle' : undefined}
          systemImage={image}
          systemImageSize={
            image && (iconSize || scaleIcon)
              ? (iconSize ?? buttonIconSize(controlSize)) * (scaleIcon ?? 1)
              : undefined
          }
          imagePlacement={iconAfter && !icon ? 'trailing' : 'leading'}
          onPress={onPress as GlassButtonProps['onPress']}
        >
          {props.children}
        </GlassButton>
      )
    }
    return (
      <Theme name="level2">
        <ButtonFrame ref={ref} {...button.props} />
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
