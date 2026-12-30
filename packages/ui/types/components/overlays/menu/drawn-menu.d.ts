import { type ReactNode } from 'react';
import type { MenuItem } from './menu.model.js';
type MenuProps = {
    single?: boolean;
    items: readonly MenuItem[];
    onDismiss: () => boolean;
};
export declare function DrawnMenu(props: Parameters<typeof DrawnMenuContent>[0]): import("react").JSX.Element | null;
declare function DrawnMenuContent({ items, single, onDismiss, header, onCommit, commitLabel, anchorID, direction, label, }: Omit<MenuProps, 'onDismiss'> & {
    onDismiss: (selected: boolean) => void;
    header?: ReactNode;
    onCommit?: () => void;
    commitLabel?: string;
    direction?: 'ltr' | 'rtl';
    anchorID: string;
    label?: string;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=drawn-menu.d.ts.map