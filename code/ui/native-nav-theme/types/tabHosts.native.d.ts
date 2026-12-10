import { type ScrollViewProps } from 'react-native';
import type { TabHosts } from './tabHosts.js';
export declare function getTabHosts(): TabHosts | undefined;
export declare function SystemScrollContent({ children, avoidTabAccessory, minimumBottomInset, }: {
    children: React.ReactElement<ScrollViewProps>;
    avoidTabAccessory?: boolean;
    minimumBottomInset?: number;
}): import("react").JSX.Element;
export declare function SystemSplitContent({ children }: {
    children: React.ReactElement;
}): import("react").JSX.Element;
//# sourceMappingURL=tabHosts.native.d.ts.map