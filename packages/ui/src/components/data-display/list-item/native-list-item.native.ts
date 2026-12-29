import { createElement, useState, type ReactNode } from 'react'
import { Dimensions } from '../../../styling/ports/native-host'
import { ScrollView } from '../../layout/scroll-view'
import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { isAndroid, isIos } from '../../../runtime/environment'
import { useConfiguration } from '../../../styling/ComponentContext'
import { type GetProps } from '../../../styling/types/types'
import type { ListItemBehaviorProps, ListItemFrame, useListItem } from './list-item.parts'

// A custom accessory cannot be hosted by UIListContentConfiguration. Keep
// the system body line and vertical content insets when React owns the row.
const body = { family: 'System', size: 17, line: 22 } as const
export const accessoryRow = isIos
  ? {
      frame: { minHeight: 44, paddingBlock: 15 },
      title: {
        fontFamily: body.family,
        fontSize: body.size,
        lineHeight: body.line / body.size,
      },
      labelColor:
        (
          require('../../../styling/ports/native-host') as typeof import('../../../styling/ports/native-host')
        ).PlatformColor?.('labelColor') ?? 'color',
    }
  : undefined

export function getNativeListItemProps(
  props: ListItemBehaviorProps,
  host: GetProps<typeof ListItemFrame>
): ReturnType<typeof useListItem>['nativeProps'] {
  const {
    native,
    systemImage,
    title,
    children,
    subTitle,
    icon,
    iconAfter,
    accessory,
    checked,
    separator,
    dir,
  } = props
  const platform = shouldRenderNativePlatform(native)
  if (platform !== 'ios' && platform !== 'android') return
  const symbols = systemImage
    ? getNativeCapabilities().modules[
        platform === 'ios' ? 'ThestralComponents' : 'ThestralMaterialControls'
      ]
    : undefined
  const missingImage = systemImage != null && symbols?.hasSymbol?.(systemImage) === false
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
  if (!simple && process.env.NODE_ENV !== 'production')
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
  return simple
    ? {
        title: String(heading),
        subtitle: subTitle == null ? undefined : String(subTitle),
        image: missingImage ? undefined : systemImage,
        accessory: accessory ?? (checked ? 'checkmark' : 'none'),
        separator: separator ?? platform === 'ios',
        checked,
        frame,
        disabled: !!disabled,
        label: ariaLabel ?? accessibilityLabel,
        testID,
        direction: dir,
        onPress: onPress ?? onClick,
      }
    : undefined
}

// A custom leading icon cannot be expressed by the stock system row.
// Reserve both insets, two gaps and the two icon slots before allocating
// at least one short label's width. Wrapping the row as flex lines can
// leave the accessory outside Yoga's measured height.
const choiceRowWidth = 2 * 16 + 2 * 8 + 16 + 20 + 48

type RowFrame = GetProps<typeof ListItemFrame> & Pick<ListItemBehaviorProps, 'onLayout'>

function scrollLabels(labels: ReactNode) {
  return createElement(
    ScrollView,
    {
      alwaysBounceVertical: false,
      disableScrollViewPanResponder: true,
      keyboardShouldPersistTaps: 'always',
      nestedScrollEnabled: true,
      scrollsToTop: false,
      style: { flexGrow: 0, flexShrink: 1 },
    },
    labels
  )
}

export function useChoiceFrame(
  customChoice: boolean,
  host: RowFrame,
  { title, subTitle, children }: ListItemBehaviorProps,
  canWrap: boolean
):
  | {
      frame: Pick<
        RowFrame,
        | 'flexDirection'
        | 'alignItems'
        | 'paddingInline'
        | 'maxHeight'
        | 'onLayout'
        | 'accessibilityLabel'
      >
      wrapLabels?: (labels: ReactNode) => ReactNode
    }
  | undefined {
  const { largeText } = useConfiguration()
  const [narrow, setNarrow] = useState(false)
  const [limit, setLimit] = useState<number>()
  const canScroll =
    largeText &&
    canWrap &&
    typeof title === 'string' &&
    (subTitle == null || typeof subTitle === 'string') &&
    children == null &&
    host.height == null &&
    host.maxHeight == null
  if (!customChoice && !canScroll) return
  const measure: NonNullable<ListItemBehaviorProps['onLayout']> = (event) => {
    const { width, height } = event.nativeEvent.layout
    if (customChoice) setNarrow(width < choiceRowWidth)
    if (canScroll) {
      // A large paragraph can outgrow the slot Yoga measured for the row.
      // Measure the full stack in a native viewport only when the row already
      // consumes a screen. Leave ordinary rows in the surrounding list.
      const viewport = Dimensions.get('window').height
      setLimit(height >= viewport - 0.5 ? viewport : undefined)
    }
    host.onLayout?.(event)
  }
  const scroll = !!(canScroll && limit)
  // Android stops deriving the row's name at the nested scroll container.
  const nameFromLabels =
    isAndroid &&
    scroll &&
    (host.onPress || host.onClick || host.onLongPress) &&
    host.accessibilityLabel == null &&
    host['aria-label'] == null &&
    host.accessibilityLabelledBy == null &&
    host['aria-labelledby'] == null
  return {
    frame: {
      onLayout: measure,
      ...(scroll && { maxHeight: limit }),
      ...(nameFromLabels && {
        accessibilityLabel: [title, subTitle].filter(Boolean).join(', '),
      }),
      ...(customChoice &&
        narrow && {
          flexDirection: host.flexDirection ?? 'column',
          alignItems: host.alignItems ?? 'stretch',
          paddingInline: host.paddingInline ?? '1',
        }),
    },
    wrapLabels: scroll ? scrollLabels : undefined,
  }
}
