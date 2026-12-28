type PressOwnerSource = "internal" | "external" | null;
export type PressOwnershipState = {
	owner: object | null;
	ownerId: number | null;
	ownerSource: PressOwnerSource;
	ownerPointerId: number | null;
	timestamp: number;
};
export declare function isPressStale(timestamp: number, now: number): boolean;
export declare function canClaimPress(state: Readonly<PressOwnershipState>, pointerId: number | null): boolean;
export declare function withinPressDistance(dx: number, dy: number): boolean;
export {};

//# sourceMappingURL=pressOwnership.d.ts.map