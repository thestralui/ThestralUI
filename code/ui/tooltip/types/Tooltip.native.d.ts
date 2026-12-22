import { type ReactNode } from 'react';
type Parts = {
    children?: ReactNode;
    'aria-label'?: string;
};
declare function Content(_props: Parts): null;
declare function Trigger({ children, 'aria-label': label }: Parts): import("react").JSX.Element;
declare function Root({ children }: Parts): import("react").JSX.Element;
export declare function TooltipGroup({ children }: Parts): import("react").JSX.Element;
export declare function closeOpenTooltips(): void;
export declare const Tooltip: import("@thestralui/helpers").Combined<typeof Root, {
    Anchor: typeof TooltipGroup;
    Trigger: typeof Trigger;
    Content: typeof Content;
    Arrow: typeof Content;
    Close: typeof Content;
}>;
export {};
//# sourceMappingURL=Tooltip.native.d.ts.map