import type { ThestralUIElementMethods } from '@thestralui/contracts/rendering/host';
export interface TextInputInstance extends ThestralUIElementMethods {
    clear(): void;
    isFocused(): boolean;
    setSelection(start: number, end: number): void;
}
//# sourceMappingURL=input-ref.d.ts.map