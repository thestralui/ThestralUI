import { type ReactNode } from 'react';
import type { MenuItem } from './menuModel.js';
type MenuProps = {
    items: readonly MenuItem[];
    onDismiss: () => void;
};
export declare function DrawnMenu({ items, onDismiss, header, anchorID, label, }: MenuProps & {
    header?: ReactNode;
    anchorID: string;
    label?: string;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=DrawnMenu.d.ts.map