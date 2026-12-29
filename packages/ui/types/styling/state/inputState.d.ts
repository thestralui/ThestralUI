import type { ThestralUIComponentState, ThestralUIComponentStateRef } from '../types/types.js';
type SetState = React.Dispatch<React.SetStateAction<ThestralUIComponentState>>;
declare function createInput(): {
    release: undefined | (() => void);
    touch: boolean;
    keyboard: boolean;
    presses: Map<SetState, ThestralUIComponentStateRef>;
};
export declare function inputState(): ReturnType<typeof createInput>;
export declare function attachInput(): void;
export {};
//# sourceMappingURL=inputState.d.ts.map