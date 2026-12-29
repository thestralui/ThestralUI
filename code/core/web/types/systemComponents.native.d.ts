import { type ComponentType } from 'react';
import type { DisclosureProps, SystemCardProps, SystemControlFrameProps, SystemEmptyProps, SystemListItemProps, SystemProgressProps, SystemSeparatorProps, SystemShapeProps, SystemTabsProps, SystemTextPlaceholderProps } from './systemComponents.js';
export declare const SystemEmpty: ComponentType<SystemEmptyProps>, SystemShape: ComponentType<SystemShapeProps>, SystemTextPlaceholder: ComponentType<SystemTextPlaceholderProps>;
export declare function SystemControlFrame({ ref, style, ...props }: SystemControlFrameProps): import("react").JSX.Element;
export declare function SystemProgress(props: SystemProgressProps): import("react").JSX.Element;
export declare function SystemDisclosure({ component, testID, ref, style, onLayout, onPress, ...props }: DisclosureProps): import("react").JSX.Element;
export declare function SystemListItem({ ref, style, onLayout, onPress, ...props }: SystemListItemProps): import("react").JSX.Element;
export declare function SystemSeparator(props: SystemSeparatorProps): import("react").JSX.Element;
export declare function SystemCard(props: SystemCardProps): import("react").JSX.Element;
export declare function SystemTabs({ ref, style, onLayout, onValueChange, ...props }: SystemTabsProps): import("react").JSX.Element;
//# sourceMappingURL=systemComponents.native.d.ts.map