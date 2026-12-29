import type { ListProps, ListRef, NativeScrollEvent } from '../fast-list/src/legend'
import type {
  ListProps as NativeProps,
  ListRef as NativeRef,
} from '../fast-list/src/legend.native'
import type {
  FastListRef,
  ListRow,
  ListRange,
  ListScrollEvent,
  WebRenderer,
} from '../fast-list/src/listTypes'
import type { NativeRenderer } from '../fast-list/src/shared'

type Assert<T extends true> = T
type Fits<Actual, Required> = [Actual] extends [Required] ? true : false
type Sample = { id: string }
type RenderRow<Props extends { renderItem?: (...args: never[]) => unknown }> = Parameters<
  NonNullable<Props['renderItem']>
>[0]

export type ListConformance = [
  Assert<Fits<typeof import('../fast-list/src/legend'), WebRenderer>>,
  Assert<Fits<typeof import('../fast-list/src/legend.native'), NativeRenderer>>,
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
