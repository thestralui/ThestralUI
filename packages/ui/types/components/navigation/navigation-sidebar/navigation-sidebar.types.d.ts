import type { NavigationTab } from '../navigation-tabs/navigation-tab-types.js';
export interface NavigationSidebarProps {
    items: readonly NavigationTab[];
    selected?: string;
    onSelect: (name: string) => void;
    title?: string;
    testID?: string;
}
//# sourceMappingURL=navigation-sidebar.types.d.ts.map