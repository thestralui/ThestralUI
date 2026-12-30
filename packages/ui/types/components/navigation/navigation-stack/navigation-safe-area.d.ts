import type { PropsWithChildren } from 'react';
export { SafeAreaInsetsContext } from '../../../styling/ports/contexts.js';
import type { SafeAreaInsets as EdgeInsets } from '@thestralui/contracts/environment/insets';
import type { StyleProp, ViewStyle } from '../../../styling/ports/native-host.js';
type Edge = keyof EdgeInsets;
export declare function SafeAreaProvider(props: PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
}>): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | Iterable<import("react").ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
export declare function SafeAreaView({ edges, children, style, }: PropsWithChildren<{
    edges?: readonly Edge[];
    style?: StyleProp<ViewStyle>;
}>): import("react").JSX.Element;
//# sourceMappingURL=navigation-safe-area.d.ts.map