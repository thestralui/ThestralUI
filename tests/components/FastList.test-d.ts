import type {
  ListProps,
  ListRef,
  NativeScrollEvent,
} from '../../packages/integrations/rendering/legend-list/src/list'
import type {
  ListProps as NativeProps,
  ListRef as NativeRef,
} from '../../packages/integrations/rendering/legend-list/src/list.native'
import type {
  FastListRef,
  ListRow,
  ListRange,
  ListScrollEvent,
  WebRenderer,
} from '../../packages/ui/src/components/layout/fast-list/fast-list.types'
import type { NativeRenderer } from '../../packages/ui/src/components/layout/fast-list/fast-list.shared'

type Assert<T extends true> = T
type Fits<Actual, Required> = [Actual] extends [Required] ? true : false
type Sample = { id: string }
type RenderRow<Props extends { renderItem?: (...args: never[]) => unknown }> = Parameters<
  NonNullable<Props['renderItem']>
>[0]

export type ListConformance = [
  Assert<
    Fits<
      typeof import('../../packages/integrations/rendering/legend-list/src/list'),
      WebRenderer
    >
  >,
  Assert<
    Fits<
      typeof import('../../packages/integrations/rendering/legend-list/src/list.native'),
      NativeRenderer
    >
  >,
  Assert<Fits<RenderRow<ListProps<Sample>>, ListRow<Sample>>>,
  Assert<Fits<RenderRow<NativeProps<Sample>>, ListRow<Sample>>>,
  Assert<Fits<ReturnType<ListRef['getState']>, ListRange>>,
  Assert<Fits<ReturnType<NativeRef['getState']>, ListRange>>,
  Assert<Fits<NativeScrollEvent, ListScrollEvent>>,
  Assert<
    Fits<
      Parameters<NonNullable<NativeProps<Sample>['onScroll']>>[0]['nativeEvent'],
      ListScrollEvent
    >
  >,
  Assert<Fits<ListRef, FastListRef>>,
  Assert<Fits<NativeRef, FastListRef>>,
  Assert<Fits<FastListRef, Pick<ListRef, keyof FastListRef>>>,
  Assert<Fits<FastListRef, Pick<NativeRef, keyof FastListRef>>>,
]
