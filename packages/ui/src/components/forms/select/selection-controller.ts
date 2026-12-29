import { isWeb } from '../../../runtime/environment'
import { compareOrder, hasOrder } from '../../../runtime/ports/option-order'
import type { ReactNode } from 'react'
import type { SelectActiveChangeDetails } from './select.types'

import {
  normalizeSelectSelection,
  selectedValuesFromSelection,
  toggleSelectedValue,
  type SelectMode,
  type SelectSelection,
} from './select.model'
export * from './select.model'

export type SelectRegisteredItem = {
  id: symbol
  value: string
  disabled: boolean
  textValue?: string
  label?: ReactNode
}

export type SelectItemRegistration = {
  id: symbol
  update(item: Partial<Omit<SelectRegisteredItem, 'id'>>): void
  setNode(node: unknown): void
  unregister(): void
}

export type SelectItemRegistry = ReturnType<typeof createSelectItemRegistry>

export function activeChangeDetails(
  reason: SelectActiveChangeDetails['reason'],
  index: number,
  event?: unknown,
  trigger?: unknown
): SelectActiveChangeDetails {
  return { reason, index, event, trigger }
}

export function getSelectLabelText(label: ReactNode): string {
  if (typeof label === 'string' || typeof label === 'number') {
    return String(label)
  }
  if (Array.isArray(label)) {
    return label.map(getSelectLabelText).join('')
  }
  if (label && typeof label === 'object' && 'props' in label) {
    return getSelectLabelText((label as any).props?.children)
  }
  return ''
}

export function createSelectItemRegistry(onChange?: () => void) {
  const items: SelectRegisteredItem[] = []
  const labelRegistrations = new Map<string, { label: ReactNode; textValue: string }[]>()
  const registrationsById = new Map<symbol, { textValue?: string; node: any }>()
  const listeners = new Set<() => void>()

  // Values resolve to their first occurrence; registrations have unique IDs.
  let indices: Map<string | symbol, number> | null = null

  const notify = () => {
    indices = null
    onChange?.()
    listeners.forEach((listener) => listener())
  }

  const getItems = () => items

  const findIndex = (key: string | symbol) => {
    if (!indices) {
      indices = new Map()
      for (let index = items.length - 1; index >= 0; index--) {
        const item = items[index]
        indices.set(item.value, index)
        indices.set(item.id, index)
      }
    }
    return indices.get(key) ?? -1
  }

  const getIndex: (value: string) => number = findIndex
  const getItem = (value: string): SelectRegisteredItem | undefined =>
    items[getIndex(value)]

  /** the mounted nodes in item order; the owner mirrors this into its list ref */
  const getNode = (item?: SelectRegisteredItem) =>
    item ? (registrationsById.get(item.id)?.node ?? null) : null
  const getNodes = () => items.map(getNode)

  const getRegisteredLabel = (value: string) => labelRegistrations.get(value)?.at(-1)

  const applyRegisteredLabel = (value: string) => {
    const registeredLabel = getRegisteredLabel(value)
    let changed = false
    for (const item of items) {
      if (item.value !== value) continue
      const nextLabel = registeredLabel?.label
      const nextTextValue =
        registrationsById.get(item.id)?.textValue || registeredLabel?.textValue
      if (item.label !== nextLabel || item.textValue !== nextTextValue) {
        item.label = nextLabel
        item.textValue = nextTextValue
        changed = true
      }
    }
    if (changed) notify()
  }

  const registerItem = (
    item: Omit<SelectRegisteredItem, 'id'>
  ): SelectItemRegistration => {
    const id = Symbol(item.value)
    const registeredLabel = getRegisteredLabel(item.value)
    const registeredItem: SelectRegisteredItem = {
      ...item,
      ...registeredLabel,
      textValue: item.textValue ?? registeredLabel?.textValue,
      id,
    }
    const registration = { textValue: item.textValue, node: null as unknown }
    registrationsById.set(id, registration)
    items.push(registeredItem)
    notify()

    return {
      id,
      update(next) {
        const index = findIndex(id)
        if (index < 0) return
        const current = items[index]
        if ('textValue' in next) {
          registration.textValue = next.textValue
        }
        const nextItem = { ...current, ...next }
        if (next.value !== undefined && next.value !== current.value) {
          const nextLabel = getRegisteredLabel(next.value)
          nextItem.label = nextLabel?.label
        }
        nextItem.textValue =
          registration.textValue ||
          getSelectLabelText(nextItem.label) ||
          (nextItem.label ? nextItem.value : undefined)
        const changed = Object.entries(next).some(
          ([key, value]) => current[key as keyof SelectRegisteredItem] !== value
        )
        const textValueChanged = current.textValue !== nextItem.textValue
        if (!changed && !textValueChanged) return
        items[index] = nextItem
        notify()
      },
      setNode(node) {
        if (registration.node === (node ?? null)) {
          if (!isWeb || !hasOrder(node)) return
          // React can move a keyed DOM node without replacing its ref.
          const index = findIndex(id)
          if (
            index < 0 ||
            (compareOrder(getNode(items[index - 1]), node) <= 0 &&
              compareOrder(node, getNode(items[index + 1])) <= 0)
          )
            return
        }
        registration.node = node || null
        if (isWeb && node) items.sort((a, b) => compareOrder(getNode(a), getNode(b)))
        notify()
      },
      unregister() {
        const index = findIndex(id)
        if (index < 0) return
        items.splice(index, 1)
        registrationsById.delete(id)
        registration.node = null
        notify()
      },
    }
  }

  const registerLabel = (value: string, label: ReactNode, textValue?: string) => {
    const registration = {
      label,
      textValue: textValue || getSelectLabelText(label) || value,
    }
    const registrations = labelRegistrations.get(value) ?? []
    registrations.push(registration)
    labelRegistrations.set(value, registrations)
    applyRegisteredLabel(value)

    return () => {
      const index = registrations.indexOf(registration)
      if (index < 0) return
      registrations.splice(index, 1)
      if (!registrations.length) labelRegistrations.delete(value)
      applyRegisteredLabel(value)
    }
  }

  const firstEnabledIndex = () => items.findIndex((item) => !item.disabled)

  const findEnabledIndex = (start: number, direction: 1 | -1, search?: string) => {
    for (let offset = 1; offset <= items.length; offset++) {
      const index = (start + direction * offset + items.length) % items.length
      const item = items[index]
      if (
        !item?.disabled &&
        (!search || typeaheadLabel(item).toLocaleLowerCase().startsWith(search))
      )
        return index
    }
    return -1
  }

  const nextEnabledIndex = (fromIndex: number | null, direction: 1 | -1) => {
    const start =
      fromIndex == null || fromIndex < 0 || fromIndex >= items.length
        ? direction === 1
          ? -1
          : 0
        : fromIndex
    return findEnabledIndex(start, direction)
  }

  const findTypeaheadIndex = (search: string, fromIndex: number | null) => {
    const normalized = search.trim().toLocaleLowerCase()
    const start = fromIndex == null || fromIndex < 0 ? -1 : fromIndex
    return normalized ? findEnabledIndex(start, 1, normalized) : -1
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    registerItem,
    registerLabel,
    getItems,
    getItem,
    getIndex,
    getNodes,
    firstEnabledIndex,
    nextEnabledIndex,
    findTypeaheadIndex,
    getDisabledIndices: () =>
      items.flatMap((item, index) => (item.disabled ? [index] : [])),
    getTypeaheadLabels: () => items.map(typeaheadLabel),
  }
}

function typeaheadLabel(item: SelectRegisteredItem) {
  return item.textValue || getSelectLabelText(item.label) || item.value
}

export function getSelectionAnchorIndex(registry: SelectItemRegistry, values: string[]) {
  for (let index = values.length - 1; index >= 0; index--) {
    const itemIndex = registry.getIndex(values[index])
    if (itemIndex >= 0) return itemIndex
  }
  return registry.firstEnabledIndex()
}

export function getInitialActiveIndex(registry: SelectItemRegistry, values: string[]) {
  const index = getSelectionAnchorIndex(registry, values)
  return registry.getItems()[index]?.disabled ? registry.firstEnabledIndex() : index
}

export function createSelectSelectionController({
  mode: initialMode,
  value: initialValue,
  registry,
}: {
  mode: SelectMode
  value: SelectSelection
  registry: SelectItemRegistry
}) {
  let mode = initialMode
  let value = normalizeSelectSelection(mode, initialValue)
  let activeIndex: number | null = null

  const selectedValues = () => selectedValuesFromSelection(value)

  const setValue = (nextValue: SelectSelection, nextMode = mode) => {
    mode = nextMode
    value = normalizeSelectSelection(mode, nextValue)
    return value
  }

  const setMode = (nextMode: SelectMode) => {
    if (mode !== nextMode) setValue(value, nextMode)
    return value
  }

  const isSelected = (itemValue: string) => selectedValues().includes(itemValue)
  const toggle = (itemValue: string) => {
    const item = registry.getItem(itemValue)
    if (item && !item.disabled)
      value = toggleSelectedValue(mode, selectedValues(), itemValue)
    return value
  }
  const selectionAnchorIndex = () => getSelectionAnchorIndex(registry, selectedValues())
  const selectionAnchor = (): SelectRegisteredItem | undefined =>
    registry.getItems()[selectionAnchorIndex()]
  const initialActiveIndex = () => getInitialActiveIndex(registry, selectedValues())

  const activeItem = () =>
    activeIndex == null ? undefined : registry.getItems()[activeIndex]

  const moveActive = (direction: 1 | -1) => {
    const nextIndex = registry.nextEnabledIndex(activeIndex, direction)
    activeIndex = nextIndex < 0 ? null : nextIndex
    return activeItem()
  }

  return {
    registry,
    get mode() {
      return mode
    },
    get value() {
      return value
    },
    get activeIndex() {
      return activeIndex
    },
    get activeItem() {
      return activeItem()
    },
    get shouldCloseOnSelect() {
      return mode === 'single'
    },
    setMode,
    setValue,
    isSelected,
    toggle,
    selectionAnchor,
    selectionAnchorIndex,
    initialActiveIndex,
    setActiveIndex(index: number | null) {
      activeIndex = index
    },
    moveActive,
  }
}

export function getSelectListboxProps(mode: SelectMode) {
  return {
    role: 'listbox' as const,
    'aria-multiselectable': mode === 'multiple' ? true : undefined,
  }
}

export function getSelectOptionProps(
  mode: SelectMode,
  selected: boolean,
  disabled: boolean,
  platform: 'web' | 'native'
) {
  if (platform === 'native') {
    return {
      accessibilityRole:
        mode === 'multiple' ? ('checkbox' as const) : ('button' as const),
      accessibilityState: {
        selected: mode === 'single' ? selected : undefined,
        checked: mode === 'multiple' ? selected : undefined,
        disabled,
      },
    }
  }
  return getWebOptionProps(selected, disabled)
}

export function getWebOptionProps(selected: boolean, disabled: boolean) {
  return {
    role: 'option' as const,
    'aria-selected': selected,
    'aria-disabled': disabled || undefined,
  }
}
