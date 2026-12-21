import { createNavigationScrollHook } from './navigationScroll'
export {
  WebNavigationBar as NavigationBar,
  WebNavigationToolbar as NavigationToolbar,
} from './WebNavigationBar'
export { WebSearchField as NavigationSearchField } from './WebSearchField'
export { NavigationHeaderCircle } from './NavigationHeaderCircle'
export { NavigationStack, type NavigationStackProps } from './NavigationStack'
export { NavigationStackProvider, type NavigationStackHosts } from './stackHosts'
export type * from './stackTypes'
export { NavigationScrollGroup, NavigationScrollGroups } from './navigationScrollGroups'

export const usesSystemNavigationBar = false

export const useNavigationScrollToTop = createNavigationScrollHook(
  usesSystemNavigationBar
)

export {
  SectionScrollView,
  CollapsingMediaScrollView,
  type CollapsingMediaScrollViewProps,
  MediaMosaic,
  DisclosureRows,
  type SectionScrollViewProps,
} from './SectionScrollView'
