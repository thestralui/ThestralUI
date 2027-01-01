import { type RefObject } from 'react';
export declare function useControlFocus<T extends {
    focus?(): void;
}>(target: RefObject<T | null>, id?: string, disabled?: boolean): RefObject<{
    focus: () => void;
}>;
//# sourceMappingURL=use-control-focus.native.d.ts.map