type PseudoState = {
    hover?: boolean;
    press?: boolean;
    focus?: boolean;
    groups?: Record<string, {
        hover?: boolean;
        press?: boolean;
        focus?: boolean;
    }>;
};
export declare function extractPseudoState(state: PseudoState & {
    group?: Record<string, {
        pseudo?: PseudoState;
    }>;
}): PseudoState;
export {};
//# sourceMappingURL=extractPseudoState.d.ts.map