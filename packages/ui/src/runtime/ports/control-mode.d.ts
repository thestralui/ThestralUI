import type { ControlSnapshot } from '../../../../contracts/src/system-ui/controls'
import type { NativeControl, MobileDecision } from '../../../../core/src/controls/decide'
import type {
  NativeValue,
  ExplicitNativePlatform,
} from '../../../../core/src/controls/platform'

type Capabilities = ControlSnapshot<Record<string, unknown>>
export function getNativeCapabilities(): Capabilities
export function resolveControl(
  name: NativeControl,
  capabilities?: Capabilities
): MobileDecision | { kind: 'web' }
export function nativeControlFailure(component: string, reason: string): void
export function validateNativeControls(names?: readonly NativeControl[]): boolean
export function guardDrawnControl(name: NativeControl, reason: string): boolean
export function shouldRenderNativePlatform(
  value?: NativeValue
): ExplicitNativePlatform | null
