/**
 * Setup gesture handler for ThestralUI native components.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * // auto-setup with all features enabled
 * import './gesture-handler'
 *
 * // or configure selectively
 * import { setupGestureHandler } from './gesture-handler.js'
 * setupGestureHandler({ pressEvents: true, sheet: false })
 * ```
 *
 * This automatically detects and configures react-native-gesture-handler
 * for use with Sheet and other gesture-aware components.
 */
import { type GestureHandlerConfig } from '@thestralui/gesture-handler/index';
export type { GestureHandlerConfig } from '@thestralui/gesture-handler/index';
export declare function getGestureHandlerConfig(): GestureHandlerConfig;
export declare function setupGestureHandler(config?: GestureHandlerConfig): void;
//# sourceMappingURL=gesture-handler.d.ts.map