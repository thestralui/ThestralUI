import type { SheetRestoration } from '@thestralui/contracts/system-ui/presentations';
type MaterialState = Partial<SheetRestoration> & {
    writeSheetState?(key: string, value: string | null): void;
};
export declare function readSheetSnapshot<T>(host: MaterialState | undefined, key: string): T | null;
export declare function openSheetSnapshot<T>(host: MaterialState | undefined, key: string): {
    restored: T | null;
    save(value: T | null): void;
};
export {};
//# sourceMappingURL=restoration.d.ts.map