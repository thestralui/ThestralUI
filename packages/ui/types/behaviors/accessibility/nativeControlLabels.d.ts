import { type ReactElement } from 'react';
/** Labels and controls can mount in either order and in separate subtrees. */
export declare function registerNativeControlLabel(id: string, text: string): () => void;
declare function useNativeCaption(id?: string): string | undefined;
export declare const useNativeControlLabel: typeof useNativeCaption;
export declare function NativePressLabel({ children, }: {
    children: ReactElement<{
        'aria-label'?: string;
    }>;
}): import("react").FunctionComponentElement<import("react").ProviderProps<string | undefined>>;
declare function usePressCaption(text?: string): void;
export declare const useNativePressCaption: typeof usePressCaption;
export {};
//# sourceMappingURL=nativeControlLabels.d.ts.map