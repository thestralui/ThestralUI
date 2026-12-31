import { checkedRuntime, currentRuntime } from '@thestralui/ui/runtime/runtime'
import type { PlatformDriver } from '@thestralui/contracts/input/pointer'
export type {
  PlatformDriverPseudoState,
  PlatformDriver,
} from '@thestralui/contracts/input/pointer'

/** register the renderer platform driver — call once at app setup, before render. */
export function setupPlatformDriver(driver: PlatformDriver): void {
  const runtime = checkedRuntime()
  ;(runtime.input ??= {}).pointer = driver
}

export function getPlatformDriver(): PlatformDriver | null {
  return (currentRuntime()?.input?.pointer as PlatformDriver | undefined) ?? null
}
