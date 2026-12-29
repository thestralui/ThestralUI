import type { ComponentType } from 'react';
declare const names: {
    readonly GlassView: 'Glass';
    readonly GlassContainer: 'GlassGroup';
    readonly NativeButton: 'GlassButton';
    readonly NativeWindowTint: 'SystemWindowTint';
    readonly NativePageControl: 'PageIndicator';
    readonly NativeProgress: 'Progress';
    readonly NativeAccordion: 'Accordion';
    readonly NativeCollapsible: 'Collapsible';
    readonly NativeListItem: 'ListItem';
    readonly NativeCard: 'Card';
    readonly SystemEmpty: 'Empty';
    readonly SystemShape: 'Shape';
    readonly SystemTextPlaceholder: 'TextPlaceholder';
    readonly NativeDivider: 'Separator';
    readonly NativeTabs: 'Tabs';
    readonly NativeSegments: 'SystemSegmentedControl';
};
type Alias = keyof typeof names;
export type GlassHosts = Record<Alias, ComponentType<any>>;
export declare function createGlassHosts(nativeControlView: (name: (typeof names)[Alias]) => ComponentType<any>): GlassHosts;
export {};
//# sourceMappingURL=glass-hosts.d.ts.map