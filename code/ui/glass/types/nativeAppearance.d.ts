import { processColor, type ViewStyle } from 'react-native';
import type { GlassProps } from './types.js';
export declare function useSystemAccent(fallback?: boolean): import("react-native").ProcessedColorValue | undefined;
export declare function useMaterialColor(value: GlassProps['tint']): any;
export declare function nativeGlassLayout(style: ViewStyle, button?: boolean): ViewStyle;
export declare const isSystemGlassPlatform: () => boolean;
export declare function materialARGB(color: Parameters<typeof processColor>[0]): number | undefined;
//# sourceMappingURL=nativeAppearance.d.ts.map