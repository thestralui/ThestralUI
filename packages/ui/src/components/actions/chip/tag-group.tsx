import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import {
  type ComponentSize,
  type GetProps,
  type ThestralUIElement,
} from '../../../styling/types/types'
import { RovingFocusGroup } from '../../../behaviors/focus/RovingFocusGroup'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import * as React from 'react'

type GroupProps = Omit<GetProps<typeof View>, 'size' | 'dir'> & {
  dir?: 'ltr' | 'rtl'
  size?: ComponentSize
  disabled?: boolean
  onRemove?: (value: string) => void
}

export type TagGroupProps = GroupProps &
  (
    | {
        type: 'single'
        value?: string
        defaultValue?: string
        onValueChange?: (value: string) => void
      }
    | {
        type?: 'multiple'
        value?: string[]
        defaultValue?: string[]
        onValueChange?: (value: string[]) => void
      }
  )

type GroupContext = {
  size?: ComponentSize
  disabled: boolean
  selection: string | string[]
  changeSelection(value: string, selected: boolean): void
  onRemove?: (value: string) => void
  register(id: string, node: React.ComponentRef<'span'>): () => void
}

export const TagGroupContext = React.createContext<GroupContext | null>(null)

const GroupFrame = styled(View, {
  displayName: 'TagGroup',
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '2',
})

export const TagGroup = createRefComponent<ThestralUIElement, TagGroupProps>(
  function TagGroup(props, ref) {
    const {
      type,
      value,
      defaultValue,
      onValueChange,
      onRemove,
      size,
      disabled = false,
      dir,
      children,
      ...frameProps
    } = props
    const direction = useDirection(dir)
    const [selection, setSelection] = useControllableState<string | string[]>({
      prop: value,
      defaultProp: defaultValue ?? (type === 'single' ? '' : []),
      onChange(next) {
        if (type === 'single') {
          if (typeof next === 'string') onValueChange?.(next)
        } else if (Array.isArray(next)) {
          onValueChange?.(next)
        }
      },
    })
    const [tabStop, setTabStop] = React.useState<string | null>(null)

    // Give the first enabled chip the entry stop. On removal, follow the
    // current DOM order, including items moved since they were registered.
    const register = React.useCallback((id: string, node: React.ComponentRef<'span'>) => {
      setTabStop((current) => current ?? id)
      return () => {
        const group = node.closest<React.ComponentRef<'span'>>('[data-tag-group]')
        if (!group) return
        const groupItems = () =>
          Array.from(
            group.querySelectorAll<React.ComponentRef<'span'>>('[data-chip-id]')
          ).filter((item) => item.closest('[data-tag-group]') === group)
        const items = groupItems()
        const index = items.indexOf(node)
        const doc = node.ownerDocument
        const hadFocus = node.parentElement?.contains(doc.activeElement)
        // Resolve after the commit: a single update can remove several tags,
        // disable a neighbor or replace the collection with new children.
        queueMicrotask(() => {
          if (!group.isConnected) return
          const eligible = (item: React.ComponentRef<'span'>) =>
            group.contains(item) && item.getAttribute('aria-disabled') !== 'true'
          if (eligible(node)) return
          const neighbor =
            items.slice(index + 1).find(eligible) ??
            items.slice(0, index).reverse().find(eligible) ??
            groupItems().find(eligible)
          setTabStop((current) =>
            current === id ? (neighbor?.dataset.chipId ?? null) : current
          )
          if (
            hadFocus &&
            (doc.activeElement === doc.body || doc.activeElement === node)
          ) {
            ;(neighbor ?? group).focus()
          }
        })
      }
    }, [])

    function changeSelection(item: string, selected: boolean) {
      setSelection((previous) => {
        if (typeof previous === 'string')
          return selected ? item : previous === item ? '' : previous
        if (previous.includes(item) === selected) return previous
        return selected ? [...previous, item] : previous.filter((value) => value !== item)
      })
    }

    const frame = (
      <GroupFrame
        {...frameProps}
        {...(isWeb
          ? { role: 'group', dir: direction, 'data-tag-group': '' }
          : { accessible: false, direction })}
        aria-disabled={disabled || undefined}
        ref={ref}
      >
        {children}
      </GroupFrame>
    )
    return (
      <TagGroupContext.Provider
        value={{ size, disabled, selection, changeSelection, onRemove, register }}
      >
        {isWeb ? (
          <RovingFocusGroup
            asChild="except-style"
            dir={direction}
            loop
            currentTabStopId={tabStop}
            onCurrentTabStopIdChange={setTabStop}
            {...(tabStop !== null && { tabIndex: -1 })}
          >
            {frame}
          </RovingFocusGroup>
        ) : (
          frame
        )}
      </TagGroupContext.Provider>
    )
  }
)
