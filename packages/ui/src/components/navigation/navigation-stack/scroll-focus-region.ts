import type { ComponentType, PropsWithChildren } from 'react'
export { View as ScrollFocusRegion } from './navigation-primitives'

export function mediaLayoutHeight(height: number) {
  return height
}

export type SectionReaderProps = PropsWithChildren<{
  accessible: false
  collapsable: false
  keepRowsVisible?: boolean
}>

export function getSectionReaderGroup(): ComponentType<SectionReaderProps> | undefined {
  return undefined
}
