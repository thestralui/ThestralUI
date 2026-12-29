export declare let requestReaderFocus: <Host>(node: Host, material: {
    requestReaderFocus(tag: number): Promise<void>;
} | undefined, findNodeHandle: (node: Host) => number | null | undefined, sendAccessibilityEvent: (node: Host, event: 'focus') => void) => void;
export declare function bindReaderFocus(host: {
    requestReaderFocus: typeof requestReaderFocus;
}): void;
//# sourceMappingURL=reader-focus.d.ts.map