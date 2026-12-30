import type { ViewInstance as View } from '../../../styling/types/native/index.js';
import type { NativeSheetRenderer, SheetNativePlatforms, SheetProps } from './sheet.types.js';
export declare function getNativeSheet(platform: SheetNativePlatforms, _props?: SheetProps): import("../../../runtime/refs/index.js").RefComponent<View, SheetProps> | null;
/** Whether the native sheet publishes its label as an Android pane title.
 * Callers can omit their own title announcement when Android owns it. */
export declare function hasNativeSheetPaneTitle(_props?: SheetProps): boolean;
export declare function setupNativeSheet(platform: SheetNativePlatforms, Renderer: NativeSheetRenderer): void;
//# sourceMappingURL=native-sheet.native.d.ts.map