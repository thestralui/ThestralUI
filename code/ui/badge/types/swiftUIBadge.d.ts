import { type ReactNode } from 'react';
import type { CommonViewModifierProps } from '@expo/ui/swift-ui';
type SwiftUI = Pick<typeof import('@expo/ui/swift-ui'), 'Text' | 'Label'>;
type Modifiers = Pick<typeof import('@expo/ui/swift-ui/modifiers'), 'badge' | 'accessibilityValue'>;
export declare function registerSwiftUI(load: () => SwiftUI & Modifiers): void;
export declare function swiftUIBadge(child: ReactNode, value: string, spokenValue: string, testID?: string): import("react").ReactElement<CommonViewModifierProps, string | import("react").JSXElementConstructor<any>> | undefined;
export {};
//# sourceMappingURL=swiftUIBadge.d.ts.map