import {
  bindStylingPortsWebNavigation,
  registerWebNavigation,
} from '@thestralui/ui/styling/ports/web-navigation'
import * as navigationHost from '@thestralui/web/react-native-compat/navigation'
import { bindNavigationFocus } from '@thestralui/ui/runtime/ports/navigation-focus'
import * as navigationFocusHost from '@thestralui/web/overlay/navigation-focus'
import { bindToolbar } from '@thestralui/ui/runtime/ports/toolbar'
import * as toolbarHost from '@thestralui/web/overlay/toolbar'
import { bindNavigationShortcut } from '@thestralui/ui/runtime/ports/navigation-shortcut'
import * as navigationShortcutHost from '@thestralui/web/input/navigation-shortcut'

registerWebNavigation(() => {
  bindStylingPortsWebNavigation({
    webNavigation: navigationHost.navigation,
  } as Parameters<typeof bindStylingPortsWebNavigation>[0])
  bindNavigationFocus({
    blurSearch: navigationFocusHost.blurSearch,
    focusVisibleSearch: navigationFocusHost.focusVisibleSearch,
    restoreSearch: navigationFocusHost.restoreSearch,
    isSearchTarget: navigationFocusHost.isSearchTarget,
    containsSearchFocus: navigationFocusHost.containsSearchFocus,
    containsLinkSelection: navigationFocusHost.containsLinkSelection,
  })
  bindToolbar({
    toolbarSlot: toolbarHost.toolbarSlot,
    toolbarPortal: toolbarHost.toolbarPortal,
  })
  bindNavigationShortcut({
    listenForSearchShortcut: navigationShortcutHost.listenForSearchShortcut,
  })
})
