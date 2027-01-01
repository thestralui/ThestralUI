import type { NavigationTab } from '../navigation-tabs/navigation-tab-types.js';
export interface NavigationSidebarProps {
    items: readonly (NavigationTab & {
        /** On web, this router link renders the row and owns navigation. */
        render?: React.ReactElement;
    })[];
    selected?: string;
    onSelect: (name: string) => void;
    title?: string;
    testID?: string;
}
//# sourceMappingURL=navigation-sidebar.types.d.ts.map