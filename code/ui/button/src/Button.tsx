import { useGetThemedIcon } from '@thestralui/helpers-thestralui'
import { ButtonNestingContext } from '@thestralui/stacks'
import type { TextParentStyles } from '@thestralui/text'
import { textParentProps, wrapChildrenInText } from '@thestralui/text'
import type {
  GetProps,
  RNViewProps,
  ThestralUIComponentPropsBaseBase,
} from '@thestralui/web'
import { splitStyleProps, styled, Text, View } from '@thestralui/web'
import type { FunctionComponent, JSX, ReactNode } from 'react'
import { cloneElement, isValidElement, useContext, useEffect } from 'react'

export const ButtonFrame = styled(View, {
  // role is the cross-platform one; render only lands on web
  role: 'button',
  render: <button type="button" />,
  tabIndex: 0,
  alignItems: 'center',
  flexDirection: 'row',
  flexWrap: 'nowrap',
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
        // @ts-ignore
        'aria-disabled': false,
      },
    },
  } as const,
})

export const ButtonText = styled(Text, {
  // flexGrow 1 pushes text to the start of its parent on native
  flexGrow: 0,
  flexShrink: 1,
})

export type ButtonIconProps = {
  children: ReactNode
  color?: string
  scaleIcon?: number
  size?: number
}

type ButtonIconInput =
  | JSX.Element
  | FunctionComponent<{ color?: any; size?: any }>
  | ((props: { color?: any; size?: any }) => ReactNode)
  | null

function ThemedIcon({
  children,
  color,
  scaleIcon = 1,
  size,
}: Omit<ButtonIconProps, 'children'> & { children: ReactNode | ButtonIconInput }) {
  const getThemedIcon = useGetThemedIcon({
    color,
    size: size === undefined ? undefined : size * scaleIcon,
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
    ? () => {}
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
          const button =
            typeof document !== 'undefined' && id ? document.getElementById(id) : null
          if (
            button?.tagName === 'BUTTON' &&
            Array.from((button as HTMLButtonElement).labels).some(
              (label) =>
                label.textContent?.trim() || label.getAttribute('aria-label')?.trim()
            )
          )
            return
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
): { isNested: boolean; props: UseButtonProps<Props> } {
  const isNested = useContext(ButtonNestingContext)
  const [wrappedTextProps, buttonProps] = splitStyleProps(propsIn, {
    expandShorthands: true,
    filter: textParentProps,
  })

  const {
    children,
    disabled,
    icon,
    iconAfter,
    iconSize,
    render,
    scaleIcon,
    ...frameProps
  } = buttonProps
  const { noTextWrap, textProps, ...textStyleProps } = wrappedTextProps

  useIconNameWarning(propsIn, isNested)

  const renderIcon = (child: ButtonIconInput | undefined) =>
    child && (
      <ThemedIcon
        color={iconColor}
        size={iconSize ?? iconSizeOption}
        scaleIcon={scaleIcon}
      >
        {child}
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
          render: render ?? <button type="button" disabled />,
        }
      : render != null && { render }

  const content = (
    <ButtonNestingContext.Provider value={true}>
      {renderIcon(icon)}
      {wrappedChildren}
      {renderIcon(iconAfter)}
    </ButtonNestingContext.Provider>
  )
  const resolvedProps = {
    ...(process.env.THESTRALUI_TARGET === 'native' &&
      disabled &&
      !isNested && { accessible: true }),
    ...frameProps,
    ...((disabled ||
      (host['aria-disabled'] == null && host.accessibilityState?.disabled == null)) && {
      'aria-disabled': !!disabled,
    }),
    ...interactionProps,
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
    props: resolvedProps,
  }
}

export type ButtonFrameProps = GetProps<typeof ButtonFrame>
