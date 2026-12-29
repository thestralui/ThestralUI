import type { ComponentRef, SyntheticEvent } from 'react'
import type { Rect } from '@thestralui/contracts/overlay/positioning'

export let sizeSelectList: (list: ComponentRef<'span'>, width: number) => void

export let arrowHeight: (arrow: ComponentRef<'span'> | null) => number

export let selectOverflow: (list: ComponentRef<'span'>, up: boolean) => number

export let observeSelectPosition: (reference: unknown, update: () => void) => () => void

export let revealSelectOption: (host: ComponentRef<'span'> | null | undefined) => void

export let clearSelectHeight: (host: ComponentRef<'span'>) => void

export let optionLayout: (node: ComponentRef<'span'>) => Rect

export let observeSelectArrows: (
  owner: ComponentRef<'span'>,
  button: ComponentRef<'span'>,
  update: () => void,
  release: () => void,
  getOverflowAncestors: (element: ComponentRef<'span'>) => SyntheticEvent['target'][]
) => () => void

export let selectListWidth: (host: ComponentRef<'span'> | null | undefined) => number

export let scrollSelectList: (
  element: ComponentRef<'span'>,
  pixelsToScroll: number,
  scrollUp: boolean
) => boolean

export function bindSelectLayout(host: {
  sizeSelectList: typeof sizeSelectList
  arrowHeight: typeof arrowHeight
  selectOverflow: typeof selectOverflow
  observeSelectPosition: typeof observeSelectPosition
  revealSelectOption: typeof revealSelectOption
  clearSelectHeight: typeof clearSelectHeight
  optionLayout: typeof optionLayout
  observeSelectArrows: typeof observeSelectArrows
  selectListWidth: typeof selectListWidth
  scrollSelectList: typeof scrollSelectList
}) {
  ;({
    sizeSelectList,
    arrowHeight,
    selectOverflow,
    observeSelectPosition,
    revealSelectOption,
    clearSelectHeight,
    optionLayout,
    observeSelectArrows,
    selectListWidth,
    scrollSelectList,
  } = host)
}
