import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
  type GetProps,
} from '@thestralui/web'
import type { ListItemBehaviorProps, ListItemFrame, useListItem } from './ListItem'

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
        separator: separator ?? true,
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
