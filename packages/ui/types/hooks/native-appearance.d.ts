import { processColor, type ViewStyle } from '../styling/ports/native-host.js';
export declare function useSystemAccent(fallback?: boolean): number | object | undefined;
export declare function useMaterialColor(value: string | undefined): any;
export declare function nativeGlassLayout(style: ViewStyle, button?: boolean): ViewStyle;
export declare const isSystemGlassPlatform: () => boolean;
export declare function materialARGB(color: Parameters<typeof processColor>[0]): number | undefined;
//# sourceMappingURL=native-appearance.d.ts.map