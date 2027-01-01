import { type ComponentType } from 'react';
import type { DisclosureProps, SystemCardProps, SystemListItemProps, SystemProgressProps, SystemSeparatorProps, SystemTabsProps } from './systemComponents.js';
type Renderer<T> = (dark: boolean, props: T) => React.ReactNode;
export declare function bindSystemComponents({ NativeAccordion, NativeCollapsible, NativeListItem, NativeTabs, NativeSegments, }: Record<'NativeAccordion' | 'NativeCollapsible' | 'NativeListItem' | 'NativeTabs' | 'NativeSegments', ComponentType<Record<string, unknown>>>, android: () => boolean, useRowSize: (height: number) => {
    style: unknown;
    onInputSize: unknown;
}, renderProgress: Renderer<SystemProgressProps>, renderSeparator: Renderer<SystemSeparatorProps>, renderCard: (dark: boolean, props: SystemCardProps, fill?: string) => React.ReactNode): {
    SystemProgress: (props: SystemProgressProps) => import("react").ReactNode;
    SystemDisclosure: ({ component, testID, ref, style, onLayout, onPress, ...props }: DisclosureProps) => import("react").JSX.Element;
    SystemCard: (props: SystemCardProps) => import("react").ReactNode;
    SystemListItem: ({ ref, style, onLayout, onPress, ...props }: SystemListItemProps) => import("react").JSX.Element;
    SystemSeparator: (props: SystemSeparatorProps) => import("react").ReactNode;
    SystemTabs: ({ ref, style, onLayout, onValueChange, ...props }: SystemTabsProps) => import("react").JSX.Element;
};
export {};
//# sourceMappingURL=systemFrames.d.ts.map