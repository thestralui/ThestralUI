import type { ComponentType } from 'react';
type SymbolProps = {
    name: string;
    size: number;
    color?: string | object;
    weight?: string;
    effect?: string;
    trigger?: string | number | boolean;
    testID?: string;
    fitToFrame?: boolean;
};
export declare function renderSystemSymbol(SymbolHost: ComponentType<Record<string, unknown>>, android: boolean, processColor: (value: string) => unknown, { name, size, color, weight, effect, trigger, testID, fitToFrame }: SymbolProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=createSystemSymbol.d.ts.map