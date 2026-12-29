'use client'

import { useControlSize } from '../../../styling/media/use-control-size'
// Styled ListItem = @thestralui/ui's list-item behavior and parts + the default
// v2-look skin (theme palette, border, cursor, hover/press color, the outlined
// and active appearances, disabled dimming) and the sizing ladder.
// resolveSizing derives every size value from the config. @thestralui/ui
// ships no ListItem of its own: it exposes `useListItem` and the frame, text,
// title, subtitle, and icon parts, and a skin decides the rest. This is the
// single skin definition — the shadcn registry item is generated from this file.
import { type ComponentSize, type GetProps } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { resolveSizing } from '../../../styling/resolveSizing'
import { SystemControlFrame, SystemListItem } from '../../../styling/systemComponents'
import { View } from '../../../styling/types/native-view'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Children, Fragment, isValidElement } from 'react'
import { useGetThemedIcon } from '../../media/icon/use-get-themed-icon'
import {
  type ListItemBehaviorProps,
  ListItemContext,
  ListItemFrame as ListItemBehaviorFrame,
  type ListItemIconProps as ListItemBehaviorIconProps,
  ListItemSubtitle as ListItemBehaviorSubtitle,
  ListItemText as ListItemBehaviorText,
  ListItemTitle as ListItemBehaviorTitle,
  useListItem,
} from './index'
import { textParentInlineProps, wrapChildrenInText } from '../../typography/text'

export type ListItemSize = ComponentSize | boolean

const getListItemFrameSize = styled.dynamic<ListItemSize>((val, env) => {
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  return {
    // At accessibility scales the icon and labels stack. Give the enlarged
    // labels the width previously reserved for the leading and trailing insets.
    paddingInline: env.largeText ? '1' : sizing.paddingInline,
    paddingBlock: sizing.paddingBlock,
    gap: sizing.gap,
  }
})

const getListItemTextSize = styled.dynamic<ListItemSize>((val, env) => {
  if (typeof val === 'number') return { fontSize: val, lineHeight: 'normal' }
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  return {
    fontSize: sizing.fontSize,
    lineHeight: sizing.lineHeight,
  }
})

// the subtitle sits one step below the title: the previous rung's font key,
// or the rung's own at the bottom of the ladder
const getListItemSubtitleSize = styled.dynamic<ListItemSize>((val, env) => {
  if (typeof val === 'number') return { fontSize: val, lineHeight: 'normal' }
  const sizing = resolveSizing(val, env)
  if (!sizing) return
  const names = Object.keys(env.sizing.sizes)
  const prev = names[Math.max(0, names.indexOf(sizing.name) - 1)]
  const prevKey = prev != null ? env.sizing.sizes[prev]?.fontSize : undefined
  const key = prevKey ?? sizing.fontSize
  return {
    fontSize: key,
    lineHeight: key,
  }
})

// icon px for an explicit size: numbers pass through, names read the ladder,
// anything else is the default rung. undefined when nothing resolves, so the
// icon falls back to its own default size.
const listItemIconPx = (size: unknown, scaleIcon = 1): number | undefined => {
  if (typeof size === 'number') return size * scaleIcon
  const icon = resolveSizing(size as ListItemSize)?.icon ?? resolveSizing(undefined)?.icon
  return icon == null ? undefined : icon * scaleIcon
}

// the additive-border "outlined" appearance (formerly themeableVariantStyles.outlined
// from ThemeableStack, now removed from the behavior package).
const outlined = {
  backgroundColor: 'transparent hover:transparent press:transparent disabled:transparent',
  borderWidth: 1,
} as const

// Keep hover feedback under the same conditions as the active state.
// A row without a matching branch uses normal inactive feedback.
function rowFeedback(active: unknown) {
  const color = (value: unknown) => (value ? 'background' : 'background-hover')
  if (!active || typeof active !== 'object') {
    return `hover:${color(active)} press:background-press` as const
  }
  const branches = active as Record<string, boolean>
  let feedback = 'hover:' + color(branches.default)
  for (const key in branches) {
    if (key !== 'default' && branches[key] != null) {
      feedback += ' ' + key + ':hover:' + color(branches[key])
    }
  }
  return `${feedback} press:background-press` as const
}

export const ListItemFrame = styled(ListItemBehaviorFrame, {
  context: ListItemContext,
  displayName: 'ListItem',
  backgroundColor: 'background disabled:background/50',
  borderColor: 'border-color disabled:border-color-disabled',
  color: 'color',
  cursor: 'default',
  // A row can be flush with a scrollport. Keep both pixels of its
  // keyboard ring inside the row with a pixel of surface to spare.
  ...(isWeb && { outlineOffset: 'focus-visible:-3px' }),

  variants: {
    size: getListItemFrameSize,

    variant: {
      outlined,
    },

    active: styled.dynamic<boolean>(),

    disabled: {
      true: {
        color: 'placeholder-color',
        pointerEvents: 'none',
      },
    },
  } as const,
  defaultVariants: {
    size: true,
  },
}).resolve((props) => {
  if (props.disabled === true || props.role === 'presentation' || props.role === 'none')
    return
  return {
    backgroundColor:
      props.variant === 'outlined'
        ? 'hover:transparent press:transparent'
        : rowFeedback(props.active),
    borderColor: 'hover:border-color-hover press:border-color-press',
  }
})

export const ListItemText = styled(ListItemBehaviorText, {
  context: ListItemContext,
  displayName: 'ListItemText',
  variants: {
    size: getListItemTextSize,
  } as const,
  defaultVariants: {
    size: true,
  },
})

export const ListItemTitle = styled(ListItemBehaviorTitle, {
  context: ListItemContext,
  displayName: 'ListItemTitle',
  variants: {
    size: getListItemTextSize,
  } as const,
  defaultVariants: {
    size: true,
  },
})

export const ListItemSubtitle = styled(ListItemBehaviorSubtitle, {
  context: ListItemContext,
  displayName: 'ListItemSubtitle',
  variants: {
    size: getListItemSubtitleSize,
  } as const,
  defaultVariants: {
    size: true,
  },
})

export const ListItemIcon = ({
  children,
  size,
  scaleIcon = 1,
}: ListItemBehaviorIconProps) => {
  const context = ListItemContext.useStyledContext()
  const getThemedIcon = useGetThemedIcon({
    size: listItemIconPx(size ?? context.size, scaleIcon),
    color: context.color,
  })

  const icons = Children.map(children, (child) =>
    isValidElement(child) && child.type !== Fragment ? getThemedIcon(child) : child
  )
  return <>{wrapChildrenInText(ListItemText, { children: icons })}</>
}

const ListItemComponent = createStyledHOC(
  ListItemFrame,
  function ListItem(props: ListItemBehaviorProps, ref) {
    // the `icon` prop is themed here, before the frame renders, so the skin
    // resolves its px up front instead of reading them back off the context
    const contextSize = ListItemContext.useStyledContext()?.size
    const size = useControlSize(
      props.size ?? contextSize ?? true,
      useThemeScheme(),
      isAndroid
    )
    const scaleIcon = props.scaleIcon ?? 1
    const iconSize = listItemIconPx(props.iconSize ?? size, scaleIcon)
    const { props: listItemProps, nativeProps } = useListItem(
      {
        ...props,
        iconSize,
        scaleIcon: 1,
      },
      { Title: ListItemTitle, Subtitle: ListItemSubtitle, Text: ListItemText }
    )
    if (nativeProps) {
      const { frame, ...row } = nativeProps
      return (
        <View alignSelf="stretch" {...frame} asChild ref={ref}>
          <SystemControlFrame>
            <SystemListItem {...row} />
          </SystemControlFrame>
        </View>
      )
    }
    return <ListItemFrame ref={ref} {...listItemProps} />
  },
  { staticConfig: { inlineProps: textParentInlineProps } }
)

export const ListItem = withStaticProperties(ListItemComponent, {
  Apply: ListItemContext.Provider,
  Frame: ListItemFrame,
  Icon: ListItemIcon,
  Subtitle: ListItemSubtitle,
  Text: ListItemText,
  Title: ListItemTitle,
})

export type ListItemProps = GetProps<typeof ListItemComponent>
