import { XStack } from '@thestralui/stacks';
import { type ComponentPropsWithRef, type ReactNode } from 'react';
/** Two independent scroll regions inside a bounded sheet or dialog.
 * Selection follows the visible section. The final section can reach the leading edge
 * even when its content is shorter than the viewport.
 */
export declare function SheetSectionRail<T extends {
    id: string;
}>({ sections, renderItem, renderSection, railWidth, navigationLabel, contentLabel, ...props }: Omit<ComponentPropsWithRef<typeof XStack>, 'children' | 'rel' | 'download'> & {
    rel?: string;
    download?: boolean | string;
    sections: readonly T[];
    renderItem: (section: T, selected: boolean, select: () => void) => ReactNode;
    renderSection: (section: T) => ReactNode;
    railWidth: number;
    navigationLabel: string;
    contentLabel: string;
}): import("react").JSX.Element;
//# sourceMappingURL=SheetSectionRail.d.ts.map