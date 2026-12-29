import { type ReactNode } from 'react';
import type { TooltipProps } from './tooltip.parts.js';
type Parts = {
    scope?: string;
    children?: ReactNode;
    'aria-label'?: string;
    testID?: string;
};
declare function Content(_props: Parts): null;
declare function Decoration(): null;
declare function Trigger({ scope, children, 'aria-label': label, testID }: Parts): import("react").JSX.Element;
declare function Root(props: TooltipProps & {
    contentProps?: object;
    size?: number;
}): import("react").JSX.Element;
export declare function TooltipGroup({ children }: Parts): import("react").JSX.Element;
export declare function closeOpenTooltips(): void;
export declare const Tooltip: import("../../../styling/withStaticProperties.js").Combined<typeof Root, {
    Anchor: typeof TooltipGroup;
    Trigger: typeof Trigger;
    Content: typeof Content;
    Arrow: typeof Decoration;
    Close: typeof Decoration;
}>;
export {};
//# sourceMappingURL=tooltip.parts.native.d.ts.map