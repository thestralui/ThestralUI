import { type ReactElement } from 'react';
/** Labels and their controls may mount in either order or in separate subtrees. */
export declare function registerNativeControlLabel(id: string, text: string): () => void;
declare function useNativeCaption(id?: string): string | undefined;
export declare const useNativeControlLabel: typeof useNativeCaption;
export declare function NativePressLabel({ children, }: {
    children: ReactElement<{
        'aria-label'?: string;
    }>;
}): import("react").FunctionComponentElement<import("react").ProviderProps<string | undefined>>;
export declare function useNativePressCaption(text?: string): void;
export {};
//# sourceMappingURL=nativeControlLabels.d.ts.map