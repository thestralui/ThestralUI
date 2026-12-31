import type { GetProps } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { mergeSlotStyleProps } from '../../../styling/mergeSlotStyleProps'
import { styled } from '../../../styling/styled'
import { Slot } from '../../../styling/Slot'
import { isWeb as runtimeIsWeb } from '../../../runtime/environment'
import { Text } from '../../../styling/types/native-view'
import { useComposedRefs } from '../../../runtime/refs'
import type { Scope } from '../../../hooks/create-context'
import { createContextScope } from '../../../hooks/create-context'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { YStack } from '../stack'
import { useDirection } from '../../../hooks/use-direction'
import React from 'react'
import { controlGroupActions } from './control-group'
import { buttonGroupGap } from './button-group-gap'
import { createRowDirectionRef } from '../../../runtime/ports/group-direction'
import { mirrorGroupEdges } from './mirror-group-edges'
import { useIndex, useIndexedChildren } from './use-indexed-children'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

interface GroupContextValue {
  depth: number
  separated: boolean
  itemIndices: number[]
  lines: ReadonlyMap<number, number>
  reportLine?: (index: number, line: number) => void
  vertical: boolean
  reversed: boolean
  mirror: boolean
  disabled?: boolean
}

const GROUP_NAME = 'Group'

type ScopedProps<P> = P & { __scopeGroup?: Scope }
const [createGroupContext, createGroupScope] = createContextScope(GROUP_NAME)
const [GroupProvider, useGroupContext] = createGroupContext<GroupContextValue>(GROUP_NAME)

export const GroupFrame = styled(YStack, {
  displayName: 'GroupFrame',
})

export type GroupExtraProps = {
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
}

export type GroupProps = GetProps<typeof GroupFrame> & GroupExtraProps

function isGroupScopeProvider(type: React.ReactElement['type']) {
  return (
    (typeof type === 'function' || (typeof type === 'object' && type !== null)) &&
    'isGroupScopeProvider' in type &&
    type.isGroupScopeProvider === true
  )
}

function hasGroupItem(child: React.ReactNode): boolean {
  if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return false
  return child.type === GroupItem
    ? React.Children.toArray(child.props.children).length > 0
    : isGroupScopeProvider(child.type) && hasGroupItem(child.props.children)
}

function flattenSlots(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return [child]
    if (child.type === React.Fragment) return flattenSlots(child.props.children)
    if (isGroupScopeProvider(child.type)) {
      return flattenSlots(child.props.children).map((leaf, index) =>
        React.cloneElement(
          child,
          {
            key:
              child.key +
              ':' +
              (React.isValidElement(leaf) ? (leaf.key ?? index) : index),
          },
          leaf
        )
      )
    }
    if (child.type !== GroupItem) return [child]
    const content = child.props.children
    if (
      !Array.isArray(content) &&
      !(React.isValidElement(content) && content.type === React.Fragment)
    )
      return [child]
    return flattenSlots(content).map((leaf, index) =>
      React.cloneElement(
        child,
        {
          key:
            child.key + ':' + (React.isValidElement(leaf) ? (leaf.key ?? index) : index),
        },
        leaf
      )
    )
  })
}

// Group.Item passes physical corners to custom children. Follow the row's
// inherited direction when the document or a closer ancestor changes it.
function useInheritedRowDirection() {
  const [rtl, setRTL] = React.useState(false)
  const [observe] = React.useState(() =>
    isWeb ? createRowDirectionRef(setRTL) : undefined
  )
  return { rtl, observe }
}

function createGroup(verticalDefault: boolean) {
  return withStaticProperties(
    createStyledHOC(GroupFrame, (propsIn: ScopedProps<GroupExtraProps>, ref) => {
      const props: ScopedProps<GroupProps> = propsIn
      const {
        __scopeGroup,
        children: childrenProp,
        orientation = verticalDefault ? 'vertical' : 'horizontal',
        disabled,
        ...restProps
      } = props

      const localDirection = props.direction ?? ('dir' in props ? props.dir : undefined)
      const inlineDirection = useDirection(
        localDirection === 'ltr' || localDirection === 'rtl' ? localDirection : undefined,
        null
      )
      const direction =
        props.flexDirection ?? (orientation === 'vertical' ? 'column' : 'row')
      const vertical = direction === 'column' || direction === 'column-reverse'
      const reversed = direction === 'column-reverse' || direction === 'row-reverse'
      const inherit = isWeb && !vertical && !inlineDirection
      const { rtl, observe } = useInheritedRowDirection()
      const rowRef = useComposedRefs(ref, observe)
      const depth = useIndex()?.indexPath.length ?? 0
      const [lines, setLines] = React.useState(() => new Map<number, number>())
      const reportLine = React.useCallback((index: number, line: number) => {
        setLines((current) =>
          current.get(index) === line ? current : new Map(current).set(index, line)
        )
      }, [])
      const children = flattenSlots(childrenProp)
      const indexedChildren = useIndexedChildren(children)
      const itemIndices = children.flatMap((child, index) =>
        hasGroupItem(child) ? [index] : []
      )
      const materialGap = isWeb ? undefined : buttonGroupGap(children, GroupItem)
      // Material spaces native buttons apart. Only connected controls
      // should lose corners and borders on the edges they share.
      const separated =
        materialGap != null &&
        !!((vertical ? props.rowGap : props.columnGap) ?? props.gap ?? materialGap)
      const actions =
        !isWeb &&
        !vertical &&
        !reversed &&
        !props.asChild &&
        props.gap == null &&
        props.columnGap == null
          ? controlGroupActions(children, GroupItem, disabled)
          : undefined

      return (
        <GroupProvider
          depth={depth}
          itemIndices={itemIndices}
          lines={lines}
          reportLine={
            (props.flexWrap ?? (vertical ? 'nowrap' : 'wrap')) === 'nowrap'
              ? undefined
              : reportLine
          }
          separated={separated}
          vertical={vertical}
          reversed={reversed}
          mirror={inherit ? rtl : mirrorGroupEdges(inlineDirection)}
          disabled={disabled}
          scope={__scopeGroup}
        >
          <GroupFrame
            ref={inherit ? rowRef : ref}
            {...(isWeb &&
              (restProps['aria-label'] ||
                restProps['aria-labelledby'] ||
                restProps.accessibilityLabel ||
                restProps.accessibilityLabelledBy) && { role: 'group' as const })}
            direction={inlineDirection}
            flexDirection={vertical ? 'column' : 'row'}
            flexWrap={vertical ? undefined : 'wrap'}
            gap={materialGap}
            // Keep the Material row intact so Android can center the group as a unit.
            collapsable={materialGap == null ? undefined : false}
            {...restProps}
            disabled={disabled}
            aria-disabled={disabled || restProps['aria-disabled']}
          >
            {actions ?? indexedChildren}
          </GroupFrame>
        </GroupProvider>
      )
    }),
    {
      Item: GroupItem,
    }
  )
}

export type GroupItemProps = {
  children: React.ReactNode
  /**
   * forces the item to be a starting, center or ending item and gets the respective styles
   */
  forcePlacement?: 'first' | 'center' | 'last'
}

function GroupItem(
  props: ScopedProps<GroupItemProps & Record<string, any>>
): React.ReactNode {
  const { __scopeGroup, children, forcePlacement, ...forwardedProps } = props
  const context = useGroupContext('GroupItem', __scopeGroup)
  const treeIndex = useIndex()

  if (!treeIndex) {
    throw Error('<Group.Item/> should only be used within a <Group/>')
  }

  if (!React.isValidElement(children)) {
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      (typeof children === 'string' || typeof children === 'number')
    )
      return <Text>{children}</Text>
    return children
  }

  const index = treeIndex.indexPath[context.depth]
  const line = context.reportLine ? context.lines.get(index) : undefined
  const row =
    line === undefined
      ? context.itemIndices
      : context.itemIndices.filter((key) => context.lines.get(key) === line)
  const placed = row.includes(index)
  const isFirst =
    forcePlacement === 'first' || (!forcePlacement && index === (placed ? row[0] : 0))
  const isLast =
    forcePlacement === 'last' ||
    (!forcePlacement &&
      index === (placed ? row.at(-1) : treeIndex.maxIndexPath[context.depth]))

  // zero out border radius on connecting sides
  const radiusStyles = context.separated ? {} : getZeroedRadius(isFirst, isLast, context)

  // start with forwarded props (from parent Slot via asChild)
  // then merge in group-specific props (radius styles, disabled)
  // child's own props win via mergeSlotStyleProps
  const groupProps: Record<string, any> = {
    ...forwardedProps,
    ...(isThestralUIElement(children) ||
    (process.env.THESTRALUI_TARGET !== 'native' && typeof children.type !== 'string')
      ? radiusStyles
      : {
          style: mergeSlotStyleProps(
            { style: radiusStyles },
            { style: forwardedProps.style }
          ).style,
        }),
  }

  if (context.disabled != null) {
    groupProps.disabled =
      (children.props as any).disabled ?? forwardedProps.disabled ?? context.disabled
  }

  // use mergeSlotStyleProps to properly compose event handlers
  if (context.reportLine && isThestralUIElement(children)) {
    const onLayout = groupProps.onLayout
    groupProps.onLayout = (event: {
      nativeEvent: { layout: { x: number; y: number } }
    }) => {
      const { x, y } = event.nativeEvent.layout
      context.reportLine?.(index, context.vertical ? x : y)
      onLayout?.(event)
    }
  }
  // Raw HTML controls need the same press mapping and cancellation
  // semantics as other slotted web hosts.
  if (isWeb && typeof children.type === 'string')
    return <Slot {...groupProps}>{children}</Slot>
  const mergedProps = mergeSlotStyleProps(groupProps, children.props as any)

  return React.cloneElement(children, mergedProps)
}

export const useGroupItem = (
  childrenProps: { disabled?: boolean },
  forcePlacement?: GroupItemProps['forcePlacement'],
  __scopeGroup?: Scope
) => {
  const treeIndex = useIndex()
  const context = useGroupContext('GroupItem', __scopeGroup)

  if (!treeIndex) {
    throw Error('useGroupItem should only be used within a <Group/>')
  }

  const isFirst =
    forcePlacement === 'first' ||
    (!forcePlacement && treeIndex.indexPath[context.depth] === 0)
  const isLast =
    forcePlacement === 'last' ||
    (!forcePlacement &&
      treeIndex.indexPath[context.depth] === treeIndex.maxIndexPath[context.depth])

  const radiusStyles = context.separated ? {} : getZeroedRadius(isFirst, isLast, context)

  return {
    disabled: childrenProps.disabled ?? context.disabled,
    ...radiusStyles,
  }
}

export const Group = createGroup(true)
export const YGroup = Group
export const XGroup = createGroup(false)

/**
 * returns styles that zero out border radius on the connecting/interior sides
 * children keep their own border radius on the exterior sides
 *
 * the connecting border is dropped on every item but the first, so two bordered
 * children sharing an edge draw one line between them instead of two
 */
function getZeroedRadius(
  first: boolean,
  last: boolean,
  { vertical, reversed, mirror }: GroupContextValue
) {
  const isFirst = reversed ? last : first
  const isLast = reversed ? first : last
  if (vertical) {
    // vertical: zero bottom radius of non-last items, zero top radius of non-first items
    return {
      ...(isFirst
        ? null
        : { borderTopLeftRadius: 0, borderTopRightRadius: 0, borderTopWidth: 0 }),
      ...(isLast ? null : { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }),
    }
  }
  if (mirror) {
    return {
      ...(isFirst
        ? null
        : { borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }),
      ...(isLast ? null : { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }),
    }
  }
  // horizontal: zero right radius of non-last items, zero left radius of non-first items
  return {
    ...(isFirst
      ? null
      : { borderTopLeftRadius: 0, borderBottomLeftRadius: 0, borderLeftWidth: 0 }),
    ...(isLast ? null : { borderTopRightRadius: 0, borderBottomRightRadius: 0 }),
  }
}

export { createGroupScope }
