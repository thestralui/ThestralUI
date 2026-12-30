export declare let performHaptic: <Feedback>(host: {
    feedback?(kind: Feedback): Promise<void>;
} | undefined, kind: Feedback) => void;
export declare function bindHaptics(host: {
    performHaptic: typeof performHaptic;
}): void;
//# sourceMappingURL=haptics.d.ts.map