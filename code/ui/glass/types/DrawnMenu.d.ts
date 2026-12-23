import { type ReactNode } from 'react';
import type { MenuItem } from './menuModel.js';
type MenuProps = {
    items: readonly MenuItem[];
    onDismiss: () => boolean;
};
export declare function DrawnMenu(props: Parameters<typeof DrawnMenuContent>[0]): import("react").JSX.Element | null;
declare function DrawnMenuContent({ items, onDismiss, header, onCommit, commitLabel, anchorID, label, }: Omit<MenuProps, 'onDismiss'> & {
    onDismiss: (selected: boolean) => void;
    header?: ReactNode;
    onCommit?: () => void;
    commitLabel?: string;
    anchorID: string;
    label?: string;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=DrawnMenu.d.ts.map