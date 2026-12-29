import { createNavigationScrollHook } from '../navigation-stack/navigation-scroll'
export {
  WebNavigationBar as NavigationBar,
  WebNavigationToolbar as NavigationToolbar,
} from './web-navigation-bar'
export { WebSearchField as NavigationSearchField } from '../navigation-search-field/web-search-field'
export { NavigationHeaderCircle } from './navigation-header-circle'
export {
  NavigationStack,
  type NavigationStackProps,
} from '../navigation-stack/navigation-stack.parts'
export {
  NavigationStackProvider,
  type NavigationStackHosts,
} from '../navigation-stack/stack-hosts'
export type * from '../navigation-stack/stack-types'
export {
  NavigationScrollGroup,
  NavigationScrollGroups,
} from '../navigation-stack/navigation-scroll-groups'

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
} from '../../layout/section-scroll-view/section-scroll-view.parts'
