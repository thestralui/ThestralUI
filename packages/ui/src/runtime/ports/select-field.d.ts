import type { ComponentRef } from 'react'

export function selectField(host: unknown): ComponentRef<'select'> | null
export function restoreSelection(
  field: ComponentRef<'select'>,
  selected: readonly string[]
): boolean
export function selectedLabel(field: ComponentRef<'select'>): string | undefined
export function observeSelectedText(host: unknown): (() => void) | undefined
export function selectValue(
  field: ComponentRef<'select'>,
  multiple: boolean | undefined
): string | string[]
