import type { PlatformDriver } from '@thestralui/contracts/input/pointer'
export type {
  PlatformDriverPseudoState,
  PlatformDriver,
} from '@thestralui/contracts/input/pointer'

let platformDriver: PlatformDriver | null = null

/** register the renderer platform driver — call once at app setup, before render. */
export function setupPlatformDriver(driver: PlatformDriver): void {
  platformDriver = driver
}

export function getPlatformDriver(): PlatformDriver | null {
  return platformDriver
}
