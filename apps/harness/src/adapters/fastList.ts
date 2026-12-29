import { createElement, type JSX } from 'react'
import { FastList as List } from '../../../../packages/ui/src/components/layout/fast-list/fast-list.parts'
import * as legend from '../../../../packages/integrations/rendering/legend-list/src/list'
import type { FastListProps as ListProps } from '../../../../packages/ui/src/components/layout/fast-list/fast-list.shared'

export type { FastListRef } from '../../../../packages/ui/src/components/layout/fast-list/fast-list.types'

// Existing package consumers get the platform recycler. An explicit
// renderer from the harness or docs takes precedence.
export type FastListProps<Item> = Omit<ListProps<Item>, 'renderList'> & {
  renderList?: ListProps<Item>['renderList']
}

export function FastList<Item>(props: FastListProps<Item>): JSX.Element {
  return createElement(List<Item>, { ...props, renderList: props.renderList ?? legend })
}
