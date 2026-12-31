import { createOnePortal } from '@thestralui/one-portal/index'
import { installPortal } from '../native/portalState'

export function setupOnePortal(): void {
  installPortal(createOnePortal)
}
