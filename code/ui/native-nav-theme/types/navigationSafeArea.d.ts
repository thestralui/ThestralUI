import { type PropsWithChildren } from 'react';
import type { EdgeInsets, Edge } from 'react-native-safe-area-context';
import type { StyleProp, ViewStyle } from 'react-native';
export declare const SafeAreaInsetsContext: import("react").Context<EdgeInsets | null>;
export declare function SafeAreaProvider({ children, }: PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
}>): import("react").ReactNode;
export declare function SafeAreaView({ edges, children, style, }: PropsWithChildren<{
    edges?: readonly Edge[];
    style?: StyleProp<ViewStyle>;
}>): import("react").JSX.Element;
//# sourceMappingURL=navigationSafeArea.d.ts.map