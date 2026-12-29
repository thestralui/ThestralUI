import type { ComponentRef } from 'react'
import type { Layout } from '@thestralui/contracts/rendering/layout'

export let observeSheetRows: Layout<ComponentRef<'span'>>['observeSheetRows']

export function bindSheetRows(host: { observeSheetRows: typeof observeSheetRows }) {
  ;({ observeSheetRows } = host)
}
