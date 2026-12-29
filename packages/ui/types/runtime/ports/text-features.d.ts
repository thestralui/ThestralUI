export declare let hasTextFeature: (capabilities: {
    modules: Readonly<Record<string, unknown>>;
}, feature: 'textRedaction' | 'plainLabels') => boolean | undefined;
export declare function bindTextFeatures(host: {
    hasTextFeature: typeof hasTextFeature;
}): void;
//# sourceMappingURL=text-features.d.ts.map