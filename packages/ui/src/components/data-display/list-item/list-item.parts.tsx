import { ControlSymbol } from '../../media/icon/control-symbol'
import { labelTruncation } from '../../label-truncation'
import { getThemedIconSize } from '../../media/icon/get-themed-icon-size'
import { useGetThemedIcon } from '../../media/icon/use-get-themed-icon'
import { YStack } from '../../layout/stack'
import type { TextParentStyles } from '../../typography/text'
import { SizableText, textParentProps, wrapChildrenInText } from '../../typography/text'
import type { ColorTokens, ComponentSize, GetProps } from '../../../styling/types/types'
import type { NativeValue } from '@thestralui/core/controls/platform'
import type { SystemListItem } from '../../../styling/systemComponents'
import { createStyledContext } from '../../../styling/createStyledContext'
import { getConfig } from '../../../styling/config'
import { isAndroid as runtimeIsAndroid } from '../../../runtime/environment'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { useTheme } from '../../../styling/theme/useTheme'
import { resolveSizing } from '../../../styling/resolveSizing'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/View'
import type { ElementType, FunctionComponent, JSX, ReactNode } from 'react'
import { Children, cloneElement, createContext, isValidElement, useId } from 'react'

import {
  getAccessoryRow,
  getNativeListItemProps,
  useChoiceFrame,
} from './native-list-item'

const isAndroid = process.env.THESTRALUI_TARGET !== 'web' && runtimeIsAndroid

// A trailing accessory can use a different presentation from the same
// component in the row title, leading image or outside the list.
export const ListItemAccessoryContext = createContext(false)

type IconProp = JSX.Element | FunctionComponent<{ color?: any; size?: any }> | null

/**
 * The three props every part shares. A styled component that declares this
 * context reads these from an ancestor and, for any it was passed directly,
 * republishes them to its own descendants — which is the whole mechanism for
 * getting size and color from a ListItem down to its text and icons.
 */
export const ListItemContext = createItemContext()

function createItemContext() {
  const ListItemContext = createStyledContext<{
    size?: string | boolean
    variant?: 'outlined'
    color?: ColorTokens | string
  }>({
    size: undefined,
    variant: undefined,
    color: undefined,
  })

  // The provider changes context without inserting a layout node. A Group can
  // index each item inside one Apply block independently.
  Object.assign(ListItemContext.Provider, { isGroupScopeProvider: true })
  return ListItemContext
}

// structural layout and the disabled pointer-event block. Sizing (padding,
// font) lives in a skin — see thestralui's components/ListItem.tsx
export const ListItemFrame = styled(View, {
  context: ListItemContext,
  displayName: 'ListItemFrame',
  // role is the cross-platform one; render only lands on web
  role: 'listitem',
  render: 'li',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'nowrap',
  width: '100%',
  maxWidth: '100%',
  flexDirection: 'row',

  variants: {
    disabled: {
      true: {
        pointerEvents: 'none',
      },
    },
  } as const,
}).resolve((_, { largeText }) =>
  largeText ? { flexDirection: 'column', alignItems: 'stretch' } : undefined
)

export const ListItemText = styled(SizableText, {
  context: ListItemContext,
  displayName: 'ListItemText',
  size: true,
  flexGrow: 1,
  flexShrink: 1,
  cursor: 'inherit',
}).resolve(labelTruncation)

export const ListItemSubtitle = styled(ListItemText, {
  context: ListItemContext,
  displayName: 'ListItemSubtitle',
  maxWidth: '100%',
})

export const ListItemTitle = styled(ListItemText, {
  context: ListItemContext,
  displayName: 'ListItemTitle',
})

export type ListItemIconProps = {
  children: ReactNode
  size?: string | number | boolean
  scaleIcon?: number
}

/**
 * The props `useListItem` reads and replaces, so exactly what its result omits.
 */
type ListItemConsumedProps = {
  dir?: 'ltr' | 'rtl'
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /** A platform symbol name in the leading image slot. */
  systemImage?: string
  accessory?: 'disclosure' | 'checkmark' | 'detail' | 'none'
  separator?: boolean
  checked?: boolean
  children?: ReactNode
  icon?: IconProp
  iconAfter?: IconProp
  iconSize?: string | number | boolean
  scaleIcon?: number
  subTitle?: ReactNode
  title?: ReactNode
}

export type ListItemBehaviorProps = TextParentStyles &
  ListItemConsumedProps & {
    onLayout?: React.ComponentProps<typeof SystemListItem>['onLayout']
    // read to theme an `icon` prop, then passed through untouched: the frame
    // declares the styled context, so it is what publishes these to the parts
    color?: ColorTokens | string
    size?: string | boolean
  }

/**
 * What `useListItem` returns: the caller's props minus the ones it consumed.
 * Spelled out rather than cast, so a skin that spreads the result onto a frame
 * is type-checked on exactly what it will receive.
 */
export type UseListItemProps<Props extends ListItemBehaviorProps> = Omit<
  Omit<Props, keyof TextParentStyles | keyof typeof textParentProps>,
  keyof ListItemConsumedProps
> &
  Partial<
    Pick<
      ListItemFrameProps,
      | 'role'
      | 'tabIndex'
      | 'onKeyDown'
      | 'aria-checked'
      | 'aria-labelledby'
      | 'id'
      | 'accessibilityState'
    >
  > & {
    children: ReactNode
    color?: Props['color']
  }

/**
 * ListItem behavior: theming the icon props and assembling title, subtitle, and
 * children into the frame's single child. Flat text styles are handed directly
 * to generated text, while size and color still reach the parts through the
 * styled context.
 */
// control names are not font keys ('md' is not on the type scale): translate
// through the ladder before measuring. Numbers, booleans, and anything the
// ladder does not name pass through to the font lookup as before.
type IconSizeInput = string | number | boolean | null | undefined

const toIconFontKey = (size: IconSizeInput): IconSizeInput => {
  if (typeof size !== 'string') return size
  const { sizing } = getConfig()
  if (!sizing?.sizes?.[size]) return size
  return resolveSizing(size as ComponentSize)?.fontSize ?? size
}

function RowIcon({
  icon,
  color,
  size,
}: {
  icon: IconProp
  color?: string
  size: number
}) {
  const theme = useTheme()
  const getIcon = useGetThemedIcon({
    size,
    color: color ? (theme[color]?.get?.() ?? color) : theme.color?.val,
  })
  return getIcon(icon)
}

export function useListItem<Props extends ListItemBehaviorProps>(
  propsIn: Props,
  {
    Title = ListItemTitle,
    Subtitle = ListItemSubtitle,
    Text = ListItemText,
  }: { Title?: ElementType; Subtitle?: ElementType; Text?: ElementType } = {}
): {
  props: UseListItemProps<Props>
  nativeProps?: React.ComponentProps<typeof SystemListItem> & {
    frame: GetProps<typeof View>
  }
} {
  const [wrappedTextProps, listItemProps] = splitStyleProps(propsIn, {
    expandShorthands: true,
    filter: textParentProps,
  })
  const {
    children,
    checked,
    native,
    dir,
    systemImage,
    accessory,
    separator,
    icon,
    iconAfter,
    iconSize,
    scaleIcon = 1,
    subTitle,
    title,
    ...frameProps
  } = listItemProps
  const { noTextWrap, textProps, ...textStyleProps } = wrappedTextProps
  // splitStyleProps already expanded aliases and applied authored order.
  // Publish that same color to icons and the frame's styled context.
  const color =
    typeof wrappedTextProps.color === 'string' ? wrappedTextProps.color : propsIn.color
  const host: GetProps<typeof ListItemFrame> = frameProps
  // Native accessibility groups the descendants of an accessible row.
  // Put the checkbox on the label when an accessory needs its own focus
  // target. A passive value should not disable or dim the surrounding row.
  const readOnly =
    !host.onPress &&
    !host.onClick &&
    !host.onLongPress &&
    !host.onAccessibilityTap &&
    !host.onAccessibilityAction &&
    !host.asChild
  const separateChoice =
    process.env.THESTRALUI_TARGET === 'native' &&
    checked !== undefined &&
    host.accessible !== false &&
    (readOnly || !!icon || !!iconAfter)
  const choiceFrame = useChoiceFrame(
    checked !== undefined,
    host,
    propsIn,
    !textProps?.ellipsis && !textProps?.numberOfLines
  )
  const labelChoice =
    checked !== undefined &&
    !icon &&
    !iconAfter &&
    (children == null ||
      (title == null &&
        subTitle == null &&
        (Children.count(children) === 1 ||
          Children.toArray(children).every(
            (child) => typeof child === 'string' || typeof child === 'number'
          ))))
  const webHost =
    process.env.THESTRALUI_TARGET === 'web' &&
    isValidElement<React.HTMLAttributes<React.ComponentRef<'span'>>>(host.render)
      ? host.render
      : undefined
  const webTag = webHost?.type ?? host.render
  const web = process.env.THESTRALUI_TARGET === 'web'
  const webRole = web
    ? (host.role ?? host.accessibilityRole ?? webHost?.props.role)
    : undefined
  const nativeAction = web && (webTag === 'button' || webTag === 'a')
  const splitWebChoice = web && checked !== undefined && !webRole && !!(icon || iconAfter)
  const webAction =
    process.env.THESTRALUI_TARGET === 'web' &&
    (host.onPress || host.onClick) &&
    [undefined, 'li', 'div', 'span'].some((tag) => tag === webTag) &&
    !host.asChild
  const fallbackId = useId()
  const nameFromContents =
    process.env.THESTRALUI_TARGET === 'web' &&
    (host.onPress || host.onClick || host.onLongPress) &&
    !host['aria-label'] &&
    !host.accessibilityLabel &&
    !host['aria-labelledby'] &&
    !host.accessibilityLabelledBy &&
    !webHost?.props['aria-label'] &&
    !webHost?.props['aria-labelledby']

  // the frame publishes size and color to every part below it, but an `icon`
  // prop is themed here, before the frame renders, so it reads them itself
  const context = ListItemContext.useStyledContext()
  const row =
    process.env.THESTRALUI_TARGET !== 'web' &&
    (icon || iconAfter) &&
    (typeof title === 'string' || typeof children === 'string') &&
    propsIn.size == null &&
    context.size == null &&
    host.height == null &&
    host.maxHeight == null &&
    context.variant == null &&
    !('variant' in host && host.variant) &&
    !host.asChild
      ? getAccessoryRow()
      : undefined
  const titleStyle = row
    ? {
        ...row.title,
        ...(!host.disabled &&
          !context.color &&
          !color &&
          row.labelColor && {
            color: row.labelColor,
          }),
        ...textStyleProps,
      }
    : textStyleProps
  const resolvedIconSize = getThemedIconSize(
    toIconFontKey(iconSize ?? propsIn.size ?? context.size ?? true),
    scaleIcon
  )

  // A badge owns its named sizes and paired foreground and fill. Cloning it
  // with a glyph's numeric size and tint loses that distinction at the slot.
  const rowIcon = (element: IconProp) =>
    isThestralUIElement(element) && element.type.staticConfig.displayName === 'Badge' ? (
      element
    ) : (
      <RowIcon icon={element} size={resolvedIconSize} color={color ?? context.color} />
    )

  // Slot needs the authored host. Place the row's decorations inside it.
  const target =
    host.asChild && isValidElement<{ children?: ReactNode }>(children) ? children : null
  const wrappedChildren = wrapChildrenInText(
    Text,
    { children: target ? target.props.children : children, noTextWrap, textProps },
    titleStyle
  )

  const labels =
    title != null ||
    subTitle != null ||
    labelChoice ||
    separateChoice ||
    splitWebChoice ||
    Children.toArray(children).some(isValidElement) ? (
      <YStack
        flexGrow={1}
        flexShrink={1}
        minWidth={0}
        {...(splitWebChoice && {
          role: 'checkbox' as const,
          'aria-checked': checked,
          'aria-readonly': readOnly || undefined,
          tabIndex: readOnly || host.disabled ? -1 : 0,
          onPress: host.onPress,
          onClick: host.onClick,
          onLongPress: host.onLongPress,
        })}
        {...(separateChoice && {
          accessible: true,
          role: host.role ?? (host.accessibilityRole ? undefined : ('checkbox' as const)),
          accessibilityRole: host.accessibilityRole,
          accessibilityLabel: host.accessibilityLabel ?? host['aria-label'],
          accessibilityLabelledBy:
            host.accessibilityLabelledBy ?? host['aria-labelledby'],
          accessibilityHint: host.accessibilityHint,
          accessibilityState: {
            ...host.accessibilityState,
            checked,
            disabled:
              readOnly ||
              !!host.disabled ||
              !!host.accessibilityState?.disabled ||
              host['aria-disabled'] === true,
          },
          accessibilityActions: host.accessibilityActions,
          onAccessibilityAction: host.onAccessibilityAction,
          onAccessibilityTap: host.onAccessibilityTap,
          onPress: host.onPress,
          onLongPress: host.onLongPress,
          onClick: host.onClick,
        })}
      >
        {wrapChildrenInText(Title, { children: title, textProps }, titleStyle)}
        {wrapChildrenInText(Subtitle, { children: subTitle, textProps }, textStyleProps)}
        {wrappedChildren}
      </YStack>
    ) : (
      wrappedChildren
    )

  const content = (
    <>
      {icon ? rowIcon(icon) : null}
      {choiceFrame?.wrapLabels ? choiceFrame.wrapLabels(labels) : labels}
      {iconAfter ? (
        <ListItemAccessoryContext.Provider value>
          {rowIcon(iconAfter)}
        </ListItemAccessoryContext.Provider>
      ) : null}
      {checked !== undefined && (
        <View
          aria-hidden
          accessible={false}
          pointerEvents="none"
          width={20}
          height={20}
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
          {...(process.env.THESTRALUI_TARGET !== 'web' && {
            borderWidth: isAndroid ? 2 : 0,
            borderRadius: isAndroid ? '1' : 0,
            borderColor: 'color',
            backgroundColor: isAndroid && checked ? 'color' : 'transparent',
          })}
        >
          {checked && (
            <ControlSymbol
              name="check"
              color={isAndroid ? 'background' : 'color'}
              size={isAndroid ? 14 : 20}
            />
          )}
        </View>
      )}
    </>
  )

  return {
    nativeProps:
      process.env.THESTRALUI_TARGET === 'web'
        ? undefined
        : getNativeListItemProps(
            {
              native,
              systemImage,
              accessory,
              separator,
              title,
              subTitle,
              children,
              checked,
              dir,
              icon,
              iconAfter,
            },
            host
          ),
    props: {
      ...row?.frame,
      ...(labelChoice && {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
      }),
      ...frameProps,
      ...choiceFrame?.frame,
      ...(process.env.THESTRALUI_TARGET === 'web' &&
        (host.disabled ||
          host.accessibilityState?.disabled ||
          host['aria-disabled'] === true) && { inert: true, 'aria-disabled': true }),
      ...(dir && { dir }),
      ...(process.env.THESTRALUI_TARGET === 'native' &&
        !host.role &&
        !host.accessibilityRole &&
        (host.onPress || host.onLongPress) && {
          role: 'button',
        }),
      ...(separateChoice && {
        accessible: false,
        importantForAccessibility: 'no' as const,
      }),
      ...(nativeAction &&
        !webRole && {
          role: webTag === 'button' ? ('button' as const) : ('link' as const),
        }),
      ...(splitWebChoice && { role: 'group' as const }),
      ...(checked !== undefined &&
        !separateChoice &&
        !splitWebChoice &&
        (web &&
        (webRole === 'button' || (nativeAction && webTag === 'button' && !webRole))
          ? { 'aria-pressed': checked }
          : {
              ...(!host.role && !host.accessibilityRole && { role: 'checkbox' as const }),
              'aria-checked': checked,
              ...(web && readOnly && { 'aria-readonly': true }),
              accessibilityState: { ...host.accessibilityState, checked },
            })),
      ...(webAction &&
        !splitWebChoice && {
          ...(checked === undefined && !webRole && { role: 'button' as const }),
          tabIndex: host.disabled ? -1 : (host.tabIndex ?? 0),
          ...(!host.disabled &&
            (!host.onKeyUp || checked !== undefined) && {
              onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
                host.onKeyDown?.(event)
                if (
                  !event.defaultPrevented &&
                  !event.altKey &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey &&
                  !event.currentTarget.isContentEditable &&
                  event.currentTarget === event.target &&
                  !event.nativeEvent.isComposing &&
                  (event.key === 'Enter' || event.key === ' ')
                ) {
                  event.preventDefault()
                  if (!event.repeat) event.currentTarget.click()
                }
              },
            }),
        }),
      ...(nameFromContents && {
        id: host.id ?? fallbackId,
        'aria-labelledby': host.id ?? fallbackId,
      }),
      color,
      children: target ? cloneElement(target, undefined, content) : content,
    },
  }
}

export type ListItemFrameProps = GetProps<typeof ListItemFrame>
