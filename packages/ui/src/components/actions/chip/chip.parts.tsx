import { htmlTemplates } from '../../../styling/html/htmlHosts'

import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { getTokens } from '../../../styling/config'
import { isWeb } from '../../../runtime/environment'
import { resolveSizing } from '../../../styling/resolveSizing'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { useComposedRefs } from '../../../runtime/refs'
import { View } from '../../../styling/types/native-view'
import {
  type ComponentSize,
  type GetProps,
  type ThestralUIElement,
} from '../../../styling/types/types'
import { type NativeValue } from '@thestralui/core/controls/platform'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { CloseMark } from '../../media/icon/control-symbol'
import { RovingFocusGroup } from '../../../behaviors/focus/RovingFocusGroup'
import { useControllableState } from '../../../hooks/use-controllable-state'
import * as React from 'react'
import { getFilter } from './filter'
import { TagGroupContext } from './tag-group'

export type ChipProps = Omit<GetProps<typeof View>, 'size' | 'dir'> & {
  /** A unique, nonempty value identifies this chip in a TagGroup. */
  value?: string
  selected?: boolean
  defaultSelected?: boolean
  onSelectedChange?: (selected: boolean) => void
  onRemove?: () => void
  /** Localized name formatter and visible mark for the remove action. */
  messages?: {
    removeLabel?: (name?: string | number) => string
    removeMark?: React.ReactNode
  }
  removeLabel?: string
  /** Use the system filter for a text chip without a separate remove action. */
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /** Native symbol before the label. Use icon for custom content. */
  systemImage?: string
  /** Show a system disclosure after the label. */
  disclosure?: boolean
  icon?: React.ReactNode
  trailingIcon?: React.ReactNode
  size?: ComponentSize
  dir?: 'ltr' | 'rtl'
}

const Surface = styled(View, {
  displayName: 'ChipSurface',
  flexDirection: 'row',
  alignItems: 'stretch',
  maxWidth: '100%',
  borderWidth: 1,
  borderStyle: 'solid',
  backgroundColor: 'background',
  borderColor: 'border-color',
  variants: {
    selected: {
      true: { backgroundColor: 'background-press', borderColor: 'color' },
    },
    disabled: { true: { opacity: 0.5 } },
  } as const,
})

const Action = styled(View, {
  displayName: 'ChipAction',
  render: htmlTemplates.button.type,
  role: 'button',
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'row',
  flexShrink: 1,
  cursor: 'web:pointer',
  backgroundColor: 'transparent hover:background-hover press:background-press',
  // Clear the enclosing surface's one-pixel border before the ring.
  ...(isWeb && {
    appearance: 'none',
    borderWidth: 0,
    padding: 0,
    outlineOffset: 'focus-visible:2px',
  }),
  outlineColor: 'focus-visible:outline-color',
  outlineWidth: 'focus-visible:2px',
  outlineStyle: 'focus-visible:solid',
})

const Label = styled(Text, {
  displayName: 'ChipLabel',
  color: 'color',
  userSelect: 'none',
  flexShrink: 1,
})

function DecorativeIcon({ children }: React.PropsWithChildren) {
  return (
    <View
      render={htmlTemplates.span.type}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <Label>{children}</Label>
      ) : (
        children
      )}
    </View>
  )
}

/** The same symbol and label order in a standard or custom chip surface. */
export function ChipContent({
  icon,
  trailingIcon,
  children,
}: React.PropsWithChildren<Pick<ChipProps, 'icon' | 'trailingIcon'>>) {
  return (
    <>
      {icon != null && <DecorativeIcon>{icon}</DecorativeIcon>}
      {children}
      {trailingIcon != null && <DecorativeIcon>{trailingIcon}</DecorativeIcon>}
    </>
  )
}

export const Chip = createRefComponent<ThestralUIElement, ChipProps>(
  function Chip(props, forwardedRef) {
    const {
      value,
      selected: selectedProp,
      defaultSelected = false,
      onSelectedChange,
      onRemove,
      messages,
      removeLabel,
      icon,
      trailingIcon,
      native,
      systemImage,
      disclosure,
      size,
      dir,
      theme,
      accessibilityLabel,
      accessibilityState,
      'aria-label': ariaLabel,
      disabled: disabledProp,
      children,
      onPress,
      onKeyDown,
      ...actionProps
    } = props
    const context = React.useContext(TagGroupContext)
    const group = value !== undefined ? context : null
    const [localSelected, setLocalSelected] = useControllableState({
      prop: selectedProp,
      defaultProp: defaultSelected,
      onChange: onSelectedChange,
    })
    const selected = group
      ? Array.isArray(group.selection)
        ? group.selection.includes(value!)
        : group.selection === value
      : localSelected
    const disabled = Boolean(
      disabledProp || accessibilityState?.disabled || context?.disabled
    )
    const sizing = resolveSizing(size ?? context?.size)
    const minimumTarget = isWeb ? 24 : 48
    const height = Math.max(minimumTarget, sizing?.height ?? 0)
    // Keep the mobile capsule's single-line radius when the label wraps. A
    // full radius would curve the border through the first and last lines.
    const radius = isWeb ? (getTokens().radius.full ? 'full' : height) : height / 2
    const id = React.useId()
    const actionRef = React.useRef<ThestralUIElement>(null)
    const ref = useComposedRefs(forwardedRef, actionRef)
    const register = group?.register
    React.useLayoutEffect(() => {
      if (isWeb && register && !disabled && actionRef.current) {
        return register(id, actionRef.current as React.ComponentRef<'span'>)
      }
    }, [register, id, disabled])

    const removable = Boolean(onRemove || group?.onRemove)
    function remove() {
      if (disabled || !removable) return
      if (group && selected) group.changeSelection(value!, false)
      onRemove?.()
      if (group) group.onRemove?.(value!)
    }

    const primaryName = ariaLabel ?? accessibilityLabel
    const label =
      primaryName ??
      (typeof children === 'string' || typeof children === 'number' ? children : value)
    const catalog = useMessages()
    const removeName =
      removeLabel ??
      messages?.removeLabel?.(label) ??
      (label == null
        ? catalog['chip.removeTag']
        : catalog['chip.remove'].replaceAll('{label}', () => String(label)))
    const buttonProps = {
      disabled,
      'aria-disabled': disabled,
      ...(isWeb
        ? { type: 'button' as const }
        : { accessible: true, accessibilityRole: 'button' as const }),
    }
    const press = composeEventHandlers(onPress, () => {
      if (disabled) return
      if (group) {
        group.changeSelection(value!, !selected)
        onSelectedChange?.(!selected)
      } else {
        setLocalSelected((previous) => !previous)
      }
    })
    const Filter = getFilter(native)
    // A removable tag has two independent targets. It cannot share the one
    // title, symbol and activation event owned by a platform filter.
    if (
      Filter &&
      !removable &&
      icon == null &&
      trailingIcon == null &&
      typeof children === 'string'
    ) {
      return (
        <Filter
          {...actionProps}
          ref={ref}
          title={children}
          systemImage={systemImage}
          disclosure={disclosure}
          accessibilityLabel={primaryName}
          accessibilityState={{ ...accessibilityState, disabled, selected }}
          disabled={disabled}
          direction={dir}
          onPress={press as () => void}
        />
      )
    }
    const action = (
      <Action
        ref={ref}
        minHeight={height}
        minWidth={minimumTarget}
        borderRadius={radius}
        paddingInline={sizing?.paddingInline}
        gap={sizing?.gap}
        {...actionProps}
        {...buttonProps}
        {...(isWeb
          ? {
              'data-chip-id': group ? id : undefined,
              'aria-label': primaryName,
              'aria-pressed': selected,
              'aria-keyshortcuts': removable ? 'Backspace Delete' : undefined,
              onKeyDown: composeEventHandlers(onKeyDown, (event) => {
                if (
                  removable &&
                  !disabled &&
                  (event.key === 'Backspace' || event.key === 'Delete')
                ) {
                  event.preventDefault()
                  if (!event.repeat) remove()
                }
              }),
            }
          : {
              accessibilityLabel: primaryName,
              accessibilityState: { ...accessibilityState, disabled, selected },
            })}
        onPress={press}
      >
        <ChipContent icon={icon} trailingIcon={trailingIcon}>
          <Label fontSize={sizing?.fontSize} lineHeight={sizing?.lineHeight}>
            {children}
          </Label>
        </ChipContent>
      </Action>
    )

    return (
      <Surface
        theme={theme}
        borderRadius={radius}
        selected={selected}
        disabled={disabled}
        {...(isWeb ? { dir } : { direction: dir })}
      >
        {isWeb && group ? (
          <RovingFocusGroup.Item
            asChild="except-style"
            tabStopId={id}
            tabIndex={disabled ? -1 : 0}
          >
            {action}
          </RovingFocusGroup.Item>
        ) : (
          action
        )}
        {removable && (
          <Action
            {...buttonProps}
            {...(isWeb
              ? { 'aria-label': removeName }
              : {
                  accessibilityLabel: removeName,
                  accessibilityState: { disabled },
                })}
            {...(isWeb && group && { tabIndex: -1 })}
            minWidth={height}
            minHeight={height}
            borderRadius={radius}
            onPress={remove}
          >
            {messages?.removeMark != null ? (
              <Label
                aria-hidden
                accessible={false}
                fontSize={sizing?.fontSize}
                lineHeight={sizing?.lineHeight}
              >
                {messages.removeMark}
              </Label>
            ) : (
              <CloseMark size={14} />
            )}
          </Action>
        )}
      </Surface>
    )
  }
)
