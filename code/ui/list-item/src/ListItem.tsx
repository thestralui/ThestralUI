import {
  getNativeCapabilities,
  SystemListItem,
  shouldRenderNativePlatform,
  type NativeValue,
} from '@thestralui/web'
import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { labelTruncation } from '@thestralui/helpers-thestralui/labelTruncation'
import { getThemedIconSize, useGetThemedIcon } from '@thestralui/helpers-thestralui'
import { YStack } from '@thestralui/stacks'
import type { TextParentStyles } from '@thestralui/text'
import { SizableText, textParentProps, wrapChildrenInText } from '@thestralui/text'
import type { ColorTokens, ComponentSize, GetProps } from '@thestralui/web'
import {
  createStyledContext,
  getConfig,
  isAndroid,
  resolveSizing,
  splitStyleProps,
  styled,
  View,
} from '@thestralui/web'
import type { FunctionComponent, JSX, ReactNode } from 'react'
import { Children, useId } from 'react'

type IconProp = JSX.Element | FunctionComponent<{ color?: any; size?: any }> | null

/**
 * The three props every part shares. A styled component that declares this
 * context reads these from an ancestor and, for any it was passed directly,
 * republishes them to its own descendants — which is the whole mechanism for
 * getting size and color from a ListItem down to its text and icons.
 */
export const ListItemContext = createStyledContext<{
  size?: string | boolean
  variant?: 'outlined'
  color?: ColorTokens | string
}>({
  size: undefined,
  variant: undefined,
  color: undefined,
})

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

export function useListItem<Props extends ListItemBehaviorProps>(
  propsIn: Props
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
  const host: GetProps<typeof ListItemFrame> = frameProps
  const labelChoice =
    checked !== undefined &&
    !icon &&
    !iconAfter &&
    (children == null || (!title && !subTitle && Children.count(children) === 1))
  const webChoice =
    process.env.THESTRALUI_TARGET === 'web' &&
    checked !== undefined &&
    (host.onPress || host.onClick) &&
    [undefined, 'li', 'div', 'span'].some((tag) => tag === host.render) &&
    !host.asChild
  const fallbackId = useId()
  const nameFromContents =
    process.env.THESTRALUI_TARGET === 'web' &&
    (host.onPress || host.onClick || host.onLongPress) &&
    !host['aria-label'] &&
    !host.accessibilityLabel &&
    !host['aria-labelledby'] &&
    !host.accessibilityLabelledBy

  // the frame publishes size and color to every part below it, but an `icon`
  // prop is themed here, before the frame renders, so it reads them itself
  const context = ListItemContext.useStyledContext()
  const getThemedIcon = useGetThemedIcon({
    size: getThemedIconSize(
      toIconFontKey(iconSize ?? propsIn.size ?? context.size ?? true),
      scaleIcon
    ),
    color: propsIn.color ?? context.color,
  })

  const wrappedChildren = wrapChildrenInText(
    ListItemText,
    { children, noTextWrap, textProps },
    textStyleProps
  )

  const platform = shouldRenderNativePlatform(native)
  const requested = platform === 'ios' || platform === 'android'
  const symbols =
    requested && systemImage
      ? getNativeCapabilities().modules[
          platform === 'ios' ? 'ThestralComponents' : 'ThestralMaterialControls'
        ]
      : undefined
  const missingImage = symbols?.hasSymbol?.(systemImage) === false
  if (missingImage && process.env.NODE_ENV !== 'production')
    console.warn(
      `[ThestralUI] ListItem native has no system image "${systemImage}" on ${platform}. Using a text row without the image.`
    )
  const heading = title ?? children
  const simple =
    (typeof heading === 'string' || typeof heading === 'number') &&
    (subTitle == null || typeof subTitle === 'string' || typeof subTitle === 'number') &&
    (title == null || children == null) &&
    !icon &&
    !iconAfter &&
    !host.asChild &&
    !host.onLongPress &&
    !('variant' in host && host.variant === 'outlined')
  if (requested && !simple && process.env.NODE_ENV !== 'production')
    console.warn(
      '[ThestralUI] ListItem native supports text, systemImage and a system accessory. Using a drawn row for custom content, outlined styling, asChild or long press.'
    )
  const {
    onPress,
    onClick,
    disabled,
    testID,
    'aria-label': ariaLabel,
    accessibilityLabel,
    ...frame
  } = host
  return {
    nativeProps:
      requested && simple
        ? {
            title: String(heading),
            subtitle: subTitle == null ? undefined : String(subTitle),
            image: missingImage ? undefined : systemImage,
            accessory: accessory ?? (checked ? 'checkmark' : 'none'),
            separator: separator ?? true,
            checked,
            frame,
            disabled: !!disabled,
            label: ariaLabel ?? accessibilityLabel,
            testID,
            direction: dir,
            onPress: onPress ?? onClick,
          }
        : undefined,
    props: {
      ...(labelChoice && {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
      }),
      ...frameProps,
      ...(dir && { dir }),
      ...(process.env.THESTRALUI_TARGET === 'native' &&
        !host.role &&
        !host.accessibilityRole &&
        (host.onPress || host.onLongPress) && {
          role: 'button',
        }),
      ...(checked !== undefined && {
        ...(!host.role && !host.accessibilityRole && { role: 'checkbox' as const }),
        'aria-checked': checked,
        accessibilityState: { ...host.accessibilityState, checked },
      }),
      ...(webChoice && {
        tabIndex: host.disabled ? -1 : (host.tabIndex ?? 0),
        ...(!host.disabled &&
          !host.onKeyDown &&
          !host.onKeyUp && {
            onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
              if (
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
      color: propsIn.color,
      children: (
        <>
          {icon ? getThemedIcon(icon) : null}
          {title || subTitle || labelChoice ? (
            <YStack flexGrow={1} flexShrink={1} minWidth={0}>
              {typeof title === 'string' ? (
                <ListItemTitle {...textStyleProps} {...textProps}>
                  {title}
                </ListItemTitle>
              ) : (
                title
              )}
              {typeof subTitle === 'string' ? (
                <ListItemSubtitle {...textStyleProps} {...textProps}>
                  {subTitle}
                </ListItemSubtitle>
              ) : (
                subTitle
              )}
              {wrappedChildren}
            </YStack>
          ) : (
            wrappedChildren
          )}
          {iconAfter ? getThemedIcon(iconAfter) : null}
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
              borderWidth={isAndroid ? 2 : 0}
              borderRadius={isAndroid ? '1' : 0}
              borderColor="color"
              backgroundColor={isAndroid && checked ? 'color' : 'transparent'}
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
      ),
    },
  }
}

export type ListItemFrameProps = GetProps<typeof ListItemFrame>
