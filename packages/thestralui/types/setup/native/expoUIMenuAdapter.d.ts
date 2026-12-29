import type { ComponentType } from 'react';
import type { NativeMenuAdapter } from './nativeMenuState.js';
export type { ExpoMenuAction, ExpoMenuViewProps } from '@thestralui/expo-ui/menu';
export type ExpoUIMenuAdapterOptions = {
    MenuView: ComponentType<any>;
};
export declare function createExpoUIMenuAdapter({ MenuView, }: ExpoUIMenuAdapterOptions): NativeMenuAdapter;
//# sourceMappingURL=expoUIMenuAdapter.d.ts.map