import { setupNativeMenu } from '../native/nativeMenuState'
import { loadZeego } from '@thestralui/zeego/menu'

export function setupZeego() {
  setupNativeMenu('zeego', loadZeego)
}
