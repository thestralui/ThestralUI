import type { ComponentRef, SyntheticEvent } from 'react'

export function fieldValue(event: { currentTarget: SyntheticEvent['target'] }): string
export function moveSegment(
  target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
): void
export function pageLanguage(): string | undefined
export function calendarFocus(
  target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
): (key: string) => void | undefined
