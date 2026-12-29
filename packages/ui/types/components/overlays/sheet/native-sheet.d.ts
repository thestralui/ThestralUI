import type { Ref } from 'react';
import type { ViewInstance as View } from '../../../styling/types/native/index.js';
import type { ComponentType } from 'react';
import type { NativeSheetRenderer, SheetNativePlatforms, SheetProps } from './sheet.types.js';
export declare function getNativeSheet(_platform: SheetNativePlatforms, _props?: SheetProps): ComponentType<SheetProps & {
    ref?: Ref<View>;
}> | null;
export declare function setupNativeSheet(_platform: SheetNativePlatforms, _Renderer: NativeSheetRenderer): void;
/** Whether the native sheet publishes its label as an Android pane title. */
export declare function hasNativeSheetPaneTitle(_props?: SheetProps): boolean;
//# sourceMappingURL=native-sheet.d.ts.map