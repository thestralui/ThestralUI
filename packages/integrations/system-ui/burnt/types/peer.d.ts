type Burnt = typeof import('burnt');
type BurntPeer = {
    readonly enabled: boolean;
    readonly toast: Burnt['toast'] | null;
    readonly dismissAllAlerts: Burnt['dismissAllAlerts'] | null;
};
export declare function createBurntPeer(): BurntPeer;
export {};
//# sourceMappingURL=peer.d.ts.map