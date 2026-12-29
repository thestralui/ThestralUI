import { type ReactNode } from 'react';
import type { PortalItemProps, PortalPlacement } from './types.js';
declare function getPlacement(): PortalPlacement;
export declare const PortalItem: typeof NativePortalItem & {
    getPlacement: typeof getPlacement;
};
declare function NativePortalItem(props: PortalItemProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
export {};
//# sourceMappingURL=GorhomPortalItem.native.d.ts.map