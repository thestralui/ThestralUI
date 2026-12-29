import type { SheetRestoration } from '@thestralui/contracts/system-ui/presentations';
type MaterialState = Partial<SheetRestoration> & {
    writeSheetState?(key: string, value: string | null): void;
};
export declare let readSheetSnapshot: <T>(host: MaterialState | undefined, key: string) => T | null;
export declare let openSheetSnapshot: <T>(host: MaterialState | undefined, key: string) => {
    restored: T | null;
    save(value: T | null): void;
};
export declare function bindRestoration(host: {
    readSheetSnapshot: typeof readSheetSnapshot;
    openSheetSnapshot: typeof openSheetSnapshot;
}): void;
export {};
//# sourceMappingURL=restoration.d.ts.map