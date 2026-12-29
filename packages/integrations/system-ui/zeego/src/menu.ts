import type { NativeMenuAdapter } from '../../../../contracts/src/system-ui/menus'

export function loadZeego(): NativeMenuAdapter | null {
  try {
    return {
      name: 'zeego',
      Menu: require('zeego/dropdown-menu'),
      ContextMenu: require('zeego/context-menu'),
    }
  } catch {
    return null
  }
}
