import type { SafeAreaInsets } from './use-safe-area-insets.js';
export { SafeAreaInsetsContext, SafeAreaFrameContext, } from '../../../styling/ports/contexts.js';
/**
 * live safe-area insets (notch / status bar / home indicator).
 *
 * setup-safe-area installs a context-to-store feed so every store subscriber
 * sees provider updates. Without that setup, keep the direct context read that
 * lets Sheet work independently.
 */
export declare function useSafeAreaInsets(): SafeAreaInsets | null;
//# sourceMappingURL=use-safe-area-insets.native.d.ts.map