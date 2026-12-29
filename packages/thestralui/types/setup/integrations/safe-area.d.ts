/**
 * Setup react-native-safe-area-context for ThestralUI native components.
 *
 * Simply import this module at the top of your app entry point:
 *
 * @example
 * ```tsx
 * import './safe-area'
 * ```
 *
 * This automatically detects and configures react-native-safe-area-context
 * for use with ThestralUI components that need safe area awareness.
 *
 * Note: You must still wrap your app with SafeAreaProvider yourself:
 * ```tsx
 * import { SafeAreaProvider } from 'react-native-safe-area-context'
 * <SafeAreaProvider>
 *   <App />
 * </SafeAreaProvider>
 * ```
 *
 * On web, this is a no-op since CSS env(safe-area-inset-*) values work natively.
 */
export declare function setupSafeArea(): void;
//# sourceMappingURL=safe-area.d.ts.map