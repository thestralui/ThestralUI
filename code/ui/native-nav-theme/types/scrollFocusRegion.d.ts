import type { ComponentType, PropsWithChildren } from 'react';
export { View as ScrollFocusRegion } from './navigationPrimitives.js';
export declare function mediaLayoutHeight(height: number): number;
export type SectionReaderProps = PropsWithChildren<{
    accessible: false;
    collapsable: false;
    keepRowsVisible?: boolean;
}>;
export declare const SectionReaderGroup: ComponentType<SectionReaderProps> | undefined;
//# sourceMappingURL=scrollFocusRegion.d.ts.map