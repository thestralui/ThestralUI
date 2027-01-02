import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useTheme } from '../../../styling/theme/useTheme'
import { type NativeValue } from '@thestralui/core/controls/platform'
import { useGetThemedIcon } from '../../media/icon/use-get-themed-icon'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { ButtonNestingContext } from '../../../behaviors/accessibility/NestingContext'
import type { TextParentStyles } from '../../typography/text'
import { textParentProps, wrapChildrenInText } from '../../typography/text'
import type {
  GetProps,
  ThestralUIComponentPropsBaseBase,
} from '../../../styling/types/types'
import type { RNViewProps } from '../../../styling/types/RNExclusiveTypes'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/Text'
import { View } from '../../../styling/View'
import type { FunctionComponent, JSX, ReactNode } from 'react'
import { cloneElement, isValidElement, useContext, useEffect } from 'react'
import { hasButtonLabel } from '../../../runtime/ports/button-label'
import { fitButtonTitle } from './fit-button-title'

export const ButtonFrame = styled(View, {
  // role is the cross-platform one; render only lands on web
  role: 'button',
  // Render the named control directly so layout and animation drivers see its tag.
  render: process.env.THESTRALUI_TARGET === 'web' ? 'button' : undefined,
  ...(process.env.THESTRALUI_TARGET === 'web' && { type: 'button' }),
  tabIndex: 0,
  alignItems: 'center',
  flexDirection: 'row',
  flexWrap: 'nowrap',
  flexShrink: 1,
  justifyContent: 'center',

  variants: {
    variant: {
      soft: {
        width: '100%',
        borderWidth: 1,
        borderStyle: 'solid',
      },
    },
    disabled: {
      true: {
        pointerEvents: 'none',
      },
      false: {
        'aria-disabled': false,
      },
    },
  } as const,
})

export const ButtonText = styled(Text, {
  flexGrow: 0,
  flexShrink: 1,
  minWidth: 0,
  overflowWrap: 'anywhere',
})

export type ButtonIconProps = {
  children: ReactNode
  color?: string
  scaleIcon?: number
  size?: number
}

type ButtonIconInput =
  | React.ComponentProps<typeof ControlSymbol>['name']
  | JSX.Element
  | FunctionComponent<{ color?: any; size?: any }>
  | ((props: { color?: any; size?: any }) => ReactNode)
  | null

function ThemedIcon({
  children,
  color,
  scaleIcon = 1,
  size,
  defaultSize,
}: Omit<ButtonIconProps, 'children'> & {
  children: ReactNode | ButtonIconInput
  defaultSize?: number
}) {
  const theme = useTheme()
  const nominal = size ?? defaultSize
  const pixels = nominal === undefined ? undefined : nominal * scaleIcon
  // Comparing component identities would pull the glyph renderer and the
  // typography tables into every web button, including iconless buttons.
  const followsText =
    size === undefined &&
    isValidElement(children) &&
    typeof children.type === 'function' &&
    Symbol.for('thestralui.controlSymbol') in children.type
  const getThemedIcon = useGetThemedIcon({
    color: (color && theme[color]?.get?.()) || color,
    ...(followsText ? { baseSize: pixels } : { size: pixels }),
  })

  return getThemedIcon(children)
}

export const ButtonIcon: (props: ButtonIconProps) => ReturnType<typeof ThemedIcon> =
  ThemedIcon

/**
 * The props `useButton` reads and replaces. It hands the frame everything else
 * untouched, so this is exactly what its result omits.
 */
type ButtonConsumedProps = {
  children?: ReactNode
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /** Native symbol to use in place of a custom React icon. */
  systemImage?: string
  disabled?: boolean
  render?: ThestralUIComponentPropsBaseBase['render']

  icon?: ButtonIconInput
  iconAfter?: ButtonIconInput
  iconSize?: number
  scaleIcon?: number
}

/** passed straight through to the rendered `<button>` */
type ButtonHTMLProps = {
  id?: string
  title?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  accessibilityLabel?: string
  accessibilityLabelledBy?: string | string[]
  type?: 'submit' | 'reset' | 'button'
  form?: string
  formAction?: string
  formEncType?: string
  formMethod?: string
  formNoValidate?: boolean
  formTarget?: string
  name?: string
  value?: string | readonly string[] | number
}

export type ButtonBehaviorProps = TextParentStyles &
  ButtonConsumedProps &
  ButtonHTMLProps &
  Pick<RNViewProps, 'onLayout'>

/**
 * What `useButton` returns: the caller's props minus the ones it consumed, plus
 * the ones it decides. Spelled out rather than cast, so a skin that spreads the
 * result onto a frame is type-checked on exactly what it will receive.
 */
export type UseButtonProps<Props> = Omit<
  Omit<Props, keyof TextParentStyles | keyof typeof textParentProps>,
  keyof ButtonConsumedProps
> & {
  children: ReactNode
  'aria-disabled'?: boolean
  disabled?: boolean
  render?: ThestralUIComponentPropsBaseBase['render']
  tabIndex?: number
}

export type UseButtonOptions = {
  Text?: any
  iconColor?: string
  iconSize?: number
  textProps?: Record<string, unknown>
}

// Selecting the hook at module load keeps the development diagnostic out of production bundles.
const useIconNameWarning =
  process.env.NODE_ENV === 'production'
    ? undefined
    : function useIconNameWarning(propsIn: ButtonBehaviorProps, isNested: boolean) {
        const { id, icon, iconAfter, children, render } = propsIn
        const checkName =
          !isNested &&
          !!(icon || iconAfter) &&
          children == null &&
          !render &&
          !(
            [
              'aria-label',
              'aria-labelledby',
              'accessibilityLabel',
              'accessibilityLabelledBy',
              'title',
            ] as const
          ).some((key) => {
            const value = propsIn[key]
            return Array.isArray(value)
              ? value.some((entry) => typeof entry === 'string' && entry.trim())
              : typeof value === 'string' && value.trim()
          })
        useEffect(() => {
          if (!checkName) return
          // A label associated by htmlFor is available only after the button is mounted.
          if (hasButtonLabel(id)) return
          console.warn('Provide an accessible name for an icon-only Button.')
        }, [checkName, id])
      }

/**
 * Button behavior: icon theming, wrapping bare children in a text, and the html
 * nesting rules. Flat text styles are partitioned in one pass and handed to the
 * wrapped text, with no style resolution hook or text context.
 */
export function useButton<Props extends ButtonBehaviorProps>(
  propsIn: Props,
  {
    Text = ButtonText,
    iconColor,
    iconSize: iconSizeOption,
    textProps: textPropsOption,
  }: UseButtonOptions = {}
): { isNested: boolean; isNative?: boolean; props: UseButtonProps<Props> } {
  const isNested = useContext(ButtonNestingContext)
  const [wrappedTextProps, buttonProps] = splitStyleProps(propsIn, {
    expandShorthands: true,
    filter: textParentProps,
  })

  const {
    children,
    disabled: ownDisabled,
    icon,
    iconAfter,
    iconSize,
    native,
    systemImage,
    render,
    scaleIcon,
    ...frameProps
  } = buttonProps
  const disabled = useConfiguration().fieldsetDisabled || ownDisabled
  const { noTextWrap, textProps, ...textStyleProps } = wrappedTextProps

  useIconNameWarning?.(propsIn, isNested)

  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.THESTRALUI_TARGET === 'web' &&
    (systemImage || typeof icon === 'string' || typeof iconAfter === 'string')
  ) {
    console.warn(
      'Button symbol names are native-only. Use a React icon for web. The button keeps its label.'
    )
  }

  const renderIcon = (child: ButtonIconInput | undefined) =>
    child &&
    (process.env.THESTRALUI_TARGET === 'native' || typeof child !== 'string') && (
      <ThemedIcon
        color={
          iconColor ??
          (typeof propsIn.color === 'string'
            ? propsIn.color
            : disabled
              ? 'placeholder-color'
              : undefined)
        }
        size={iconSize}
        defaultSize={iconSizeOption}
        scaleIcon={scaleIcon}
      >
        {process.env.THESTRALUI_TARGET === 'native' && typeof child === 'string' ? (
          <ControlSymbol name={child} />
        ) : (
          child
        )}
      </ThemedIcon>
    )
  // adjacent text children join into one Text: `<Button>hi {name}</Button>` is
  // two children, and wrapping them separately lays them out with a gap,
  // ellipsizes per fragment, reads as fragments to assistive tech, and throws
  // "Text strings must be rendered within a <Text>" for a bare number on native
  const host: GetProps<typeof ButtonFrame> = frameProps
  const slot =
    host.asChild && isValidElement<{ children?: ReactNode }>(children) ? children : null
  const wrappedChildren = wrapChildrenInText(
    Text,
    { children: slot ? slot.props.children : children, noTextWrap, textProps },
    {
      ...(process.env.THESTRALUI_TARGET === 'native' &&
        !isNested &&
        (frameProps['aria-label'] || frameProps.accessibilityLabel) && {
          'aria-hidden': true,
        }),
      ...textPropsOption,
      ...textStyleProps,
    }
  )

  // Nested buttons act as presentation parts. Clear activation handlers and use
  // a span so the enclosing button keeps its single focus stop.
  const interactionProps = isNested
    ? {
        role: 'none',
        tabIndex: -1,
        'aria-disabled': undefined,
        disabled: undefined,
        onPress: undefined,
        onPressIn: undefined,
        onPressOut: undefined,
        onLongPress: undefined,
        onClick: undefined,
        onKeyDown: undefined,
        onKeyUp: undefined,
        render: render ?? ('span' as const),
      }
    : disabled
      ? {
          disabled: true,
          tabIndex: -1,
          render: render ?? (
            <button
              type="button"
              disabled
              aria-label={host['aria-label'] ?? host.accessibilityLabel}
            >
              {children}
            </button>
          ),
        }
      : render != null && { render }

  // Even an empty provider counts as children on a void render target.
  const content =
    children == null && !icon && !iconAfter ? null : (
      <ButtonNestingContext.Provider value={true}>
        {renderIcon(icon)}
        {process.env.THESTRALUI_TARGET === 'native' &&
        !icon &&
        !iconAfter &&
        !isNested &&
        !slot
          ? fitButtonTitle(wrappedChildren)
          : wrappedChildren}
        {renderIcon(iconAfter)}
      </ButtonNestingContext.Provider>
    )
  const webLink =
    process.env.THESTRALUI_TARGET === 'web' &&
    !isNested &&
    (slot?.type === 'a' ||
      render === 'a' ||
      (isValidElement(render) && render.type === 'a') ||
      (render == null && 'href' in frameProps && frameProps.href != null))

  const resolvedProps = {
    ...(process.env.THESTRALUI_TARGET === 'native' &&
      children == null &&
      (icon || iconAfter || systemImage) &&
      propsIn.title &&
      !host.accessibilityLabel &&
      !host['aria-label'] &&
      !host.accessibilityLabelledBy &&
      !host['aria-labelledby'] && { accessibilityLabel: propsIn.title }),
    ...(process.env.THESTRALUI_TARGET === 'native' &&
      disabled &&
      !isNested && { accessible: true }),
    ...frameProps,
    ...((disabled ||
      (host['aria-disabled'] == null && host.accessibilityState?.disabled == null)) && {
      'aria-disabled': !!disabled,
    }),
    ...interactionProps,
    ...(webLink && { render: render ?? 'a', role: host.role ?? 'link' }),
    children: slot
      ? slot.props.children != null || icon || iconAfter
        ? cloneElement(slot, undefined, content)
        : slot
      : host.asChild
        ? children
        : content,
  }

  return {
    isNested,
    ...(process.env.THESTRALUI_TARGET === 'native' && {
      isNative: !isNested && !!shouldRenderNativePlatform(native),
    }),
    props: resolvedProps,
  }
}

export type ButtonFrameProps = GetProps<typeof ButtonFrame>
