export declare function hostKey(host: object): object;
export declare function createHostDiscovery<State extends object>(link: (host: object, state: State) => void, schedule: () => void): {
    register: (style: object, state: State) => void;
    capture: (node: unknown) => void;
    mode: () => 'discover' | 'ref';
    flush: () => void;
    reset: () => void;
};
//# sourceMappingURL=nativeStyleDiscovery.d.ts.map