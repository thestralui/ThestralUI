import type { ComponentRef, SyntheticEvent } from 'react'

export let fieldValue: (event: { currentTarget: SyntheticEvent['target'] }) => string

export let moveSegment: (
  target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
) => void

export let pageLanguage: () => string | undefined

export let calendarFocus: (
  target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
) => (key: string) => void | undefined

export function bindInputControls(host: {
  fieldValue: typeof fieldValue
  moveSegment: typeof moveSegment
  pageLanguage: typeof pageLanguage
  calendarFocus: typeof calendarFocus
}) {
  ;({ fieldValue, moveSegment, pageLanguage, calendarFocus } = host)
}
