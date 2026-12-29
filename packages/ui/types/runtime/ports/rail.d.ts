import type { ComponentRef } from 'react';
type RailHost = NonNullable<ComponentRef<'div'>['parentElement']>;
export declare let createCellObserver: (first: ComponentRef<'div'>, measure: (cell: object, height?: number) => void) => ((cell: ComponentRef<'div'>) => () => void) | undefined;
export declare let observeRail: (node: RailHost, report: (offset: number, range: number) => void) => () => void;
export declare let scrollRail: (node: RailHost, pages: number, reduceMotion: boolean) => void;
export declare let atScrollStart: (node: {
    scrollTop: number;
}) => boolean;
export declare function bindRail(host: {
    createCellObserver: typeof createCellObserver;
    observeRail: typeof observeRail;
    scrollRail: typeof scrollRail;
    atScrollStart: typeof atScrollStart;
}): void;
export {};
//# sourceMappingURL=rail.d.ts.map