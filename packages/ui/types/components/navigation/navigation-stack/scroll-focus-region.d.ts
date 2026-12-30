import type { ComponentType, PropsWithChildren } from 'react';
export { View as ScrollFocusRegion } from './navigation-primitives.js';
export declare function mediaLayoutHeight(height: number): number;
export type SectionReaderProps = PropsWithChildren<{
    accessible: false;
    collapsable: false;
    keepRowsVisible?: boolean;
}>;
export declare function getSectionReaderGroup(): ComponentType<SectionReaderProps> | undefined;
//# sourceMappingURL=scroll-focus-region.d.ts.map