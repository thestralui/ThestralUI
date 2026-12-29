import type { SafeAreaFrame, SafeAreaInsets } from '@thestralui/contracts/environment/insets';
export declare let sheetWindow: (size: {
    height: number;
    width: number;
    scale: number;
}, frame: SafeAreaFrame | null | undefined, insets: SafeAreaInsets | null | undefined, screenHeight: number, edgeToEdge: () => boolean | undefined) => {
    bars: number;
    dialogHeight: number;
};
export declare function bindSheetWindow(host: {
    sheetWindow: typeof sheetWindow;
}): void;
//# sourceMappingURL=sheet-window.d.ts.map