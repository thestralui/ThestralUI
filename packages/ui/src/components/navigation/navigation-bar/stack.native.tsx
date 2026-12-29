import {
  MaterialHeader,
  MaterialToolbar,
  MaterialSearchField,
} from '../navigation-tabs/material-navigation'
import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import {
  NavigationSearchFont,
  NavigationItemTitle,
  NavigationPortrait,
  systemActionToolbar,
} from '../navigation-stack/navigation-typography'
import { createNavigationScrollHook } from '../navigation-stack/navigation-scroll'
import { useStackHosts } from '../navigation-stack/stack-hosts'
import { Platform } from '../navigation-stack/navigation-primitives'
import type {
  NavigationBarProps,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from '../navigation-stack/stack-types'

export { NavigationHeaderCircle } from './navigation-header-circle.native'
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

export const usesSystemNavigationBar = Platform.OS !== 'web'
export const useNavigationScrollToTop = createNavigationScrollHook(Platform.OS === 'ios')

function SystemNavigationBar(props: NavigationBarProps) {
  const { Header, useIsFirstRoute, useIsFocused } = useStackHosts()
  const first = useIsFirstRoute()
  const focused = useIsFocused()
  return (
    <Header
      {...props}
      first={first}
      focused={focused}
      liquidGlassActive={getNativeCapabilities().liquidGlassActive}
      Portrait={NavigationPortrait}
      titleDetail={
        (props.subtitle || props.titleMenu || props.titleAlignment) && (
          <NavigationItemTitle
            subtitle={props.subtitle}
            menu={props.titleMenu}
            alignment={props.titleAlignment}
          />
        )
      }
    />
  )
}

export function NavigationBar(props: NavigationBarProps) {
  if (
    resolveControl(
      props.largeTitle || props.titlePlacement === 'content'
        ? 'NavigationLargeTitle'
        : 'NavigationBar'
    ).kind !== 'native'
  )
    return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialHeader {...props} />
  ) : (
    <SystemNavigationBar {...props} />
  )
}

function SystemNavigationToolbar(props: NavigationToolbarProps) {
  const { Toolbar } = useStackHosts()
  const groups = props.groups.filter((group) => group.length)
  return (
    systemActionToolbar({ ...props, groups }) ?? (
      <Toolbar
        groups={groups}
        Portrait={NavigationPortrait}
        liquidGlassActive={getNativeCapabilities().liquidGlassActive}
      />
    )
  )
}

export function NavigationToolbar(props: NavigationToolbarProps) {
  if (props.hidden || resolveControl('NavigationToolbar').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialToolbar {...props} />
  ) : (
    <SystemNavigationToolbar {...props} />
  )
}

function SystemSearchField(props: NavigationSearchFieldProps) {
  const { Search, useIsFocused } = useStackHosts()
  const { accessory, submitKey, autoCorrect, spellCheck } = props
  const routeFocused = useIsFocused()
  return (
    <Search
      {...props}
      routeFocused={routeFocused}
      searchFont={
        (accessory || submitKey || autoCorrect != null || spellCheck != null) && (
          <NavigationSearchFont
            accessory={accessory}
            submitKey={submitKey}
            autoCorrect={autoCorrect}
            spellCheck={spellCheck}
          />
        )
      }
    />
  )
}

export function NavigationSearchField(props: NavigationSearchFieldProps) {
  if (resolveControl('NavigationSearchField').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialSearchField {...props} />
  ) : (
    <SystemSearchField {...props} />
  )
}

export {
  SectionScrollView,
  CollapsingMediaScrollView,
  type CollapsingMediaScrollViewProps,
  MediaMosaic,
  DisclosureRows,
  type SectionScrollViewProps,
} from '../../layout/section-scroll-view/section-scroll-view.parts'
