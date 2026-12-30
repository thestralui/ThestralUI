import { type ReactElement } from 'react';
export declare const ToolbarHost: import("react").Context<HTMLDivElement | null>;
export declare const RegisterToolbarHost: import("react").Context<((node: React.ComponentRef<'div'> | null) => void) | undefined>;
declare function screenLayout({ children }: {
    children: ReactElement;
}): import("react").JSX.Element;
export declare function getScreenLayout(): typeof screenLayout;
export {};
//# sourceMappingURL=screen-layout.d.ts.map