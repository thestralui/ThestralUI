import { setupSnap } from './wheel'

export function withPaging<T>(component: T): T {
  setupSnap()
  return component
}
