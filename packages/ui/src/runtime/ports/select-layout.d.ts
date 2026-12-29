import type { ComponentRef, SyntheticEvent } from 'react'
import type { Rect } from '../../../../contracts/src/overlay/positioning'

export function sizeSelectList(list: ComponentRef<'span'>, width: number): void
export function arrowHeight(arrow: ComponentRef<'span'> | null): number
export function selectOverflow(list: ComponentRef<'span'>, up: boolean): number
export function observeSelectPosition(reference: unknown, update: () => void): () => void
export function revealSelectOption(host: ComponentRef<'span'> | null | undefined): void
export function clearSelectHeight(host: ComponentRef<'span'>): void
export function optionLayout(node: ComponentRef<'span'>): Rect
export function observeSelectArrows(
  owner: ComponentRef<'span'>,
  button: ComponentRef<'span'>,
  update: () => void,
  release: () => void,
  getOverflowAncestors: (element: ComponentRef<'span'>) => SyntheticEvent['target'][]
): () => void
export function selectListWidth(host: ComponentRef<'span'> | null | undefined): number
export function scrollSelectList(
  element: ComponentRef<'span'>,
  pixelsToScroll: number,
  scrollUp: boolean
): boolean
