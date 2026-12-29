import type { NavigationTab } from './navigationTabTypes.js';
export interface NavigationSidebarProps {
    items: readonly NavigationTab[];
    selected?: string;
    onSelect: (name: string) => void;
    title?: string;
    testID?: string;
}
//# sourceMappingURL=navigationSidebarTypes.d.ts.map