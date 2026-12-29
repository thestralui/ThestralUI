import { type PropsWithChildren } from 'react';
import type { SafeAreaInsets as EdgeInsets } from './contracts/insets.js';
import type { StyleProp, ViewStyle } from 'react-native';
type Edge = keyof EdgeInsets;
export declare const SafeAreaInsetsContext: import("react").Context<EdgeInsets | null>;
export declare function SafeAreaProvider({ children, }: PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
}>): import("react").ReactNode;
export declare function SafeAreaView({ edges, children, style, }: PropsWithChildren<{
    edges?: readonly Edge[];
    style?: StyleProp<ViewStyle>;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=navigationSafeArea.d.ts.map