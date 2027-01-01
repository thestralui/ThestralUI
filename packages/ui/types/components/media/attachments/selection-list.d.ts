import { type ReactNode } from 'react';
import type { PickedAsset } from './asset.types.js';
type ListProps = {
    assets: readonly PickedAsset[];
    system: boolean;
    disabled: boolean;
    readOnly: boolean;
    locale?: string;
    remove(id: string): void;
    preview?(asset: PickedAsset): ReactNode;
    add?: ReactNode;
};
export declare function SelectionList(options: ListProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=selection-list.d.ts.map