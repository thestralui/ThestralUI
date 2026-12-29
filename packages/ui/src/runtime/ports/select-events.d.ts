import type { ComponentRef, MouseEvent } from 'react'

export function observeSelectPointer(
  trackOpening: (event: MouseEvent['nativeEvent']) => void,
  mouseUp: (event: MouseEvent['nativeEvent']) => void
): () => void
export function isEditableComboBox(host: unknown): boolean | undefined
export function hasSelectFocus(
  host: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
): boolean
export function focusSelectOption(host: ComponentRef<'span'>): void
export function triggerContains(trigger: unknown, target: unknown): boolean
export function restoreTriggerFocus(trigger: unknown): void
export function selectLabelledBy(
  reference: unknown,
  id: string | undefined
): string | undefined
export function focusActiveOption(
  viewport: ComponentRef<'span'> | null,
  fallback: ComponentRef<'span'> | null | undefined
): void
