import { type ComponentType, type PropsWithChildren } from 'react';
import type { SafeAreaFrame, SafeAreaInsets } from '@thestralui/contracts/environment/insets';
import type { StyleProp, ViewStyle } from '../types/native/index.js';
type SafeAreaProps = PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
    edges?: readonly (keyof SafeAreaInsets)[];
}>;
export declare let SafeAreaInsetsContext: import("react").Context<SafeAreaInsets | null>;
export declare let SafeAreaFrameContext: import("react").Context<SafeAreaFrame | null>;
export declare let SafeAreaProvider: ComponentType<SafeAreaProps>;
export declare let SafeAreaView: ComponentType<SafeAreaProps>;
export declare function bindContexts(host: {
    SafeAreaInsetsContext: typeof SafeAreaInsetsContext;
    SafeAreaFrameContext: typeof SafeAreaFrameContext;
    SafeAreaProvider: typeof SafeAreaProvider;
    SafeAreaView: typeof SafeAreaView;
} | undefined): void;
export {};
//# sourceMappingURL=contexts.d.ts.map