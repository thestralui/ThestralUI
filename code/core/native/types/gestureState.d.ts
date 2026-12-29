import type { PressGestureConfig as PressConfig } from "./contracts/pointer.js";
import type { GestureState } from "./types.js";
export declare function getSheetGestureHandlerState(): GestureState;
export declare function canChangeGestureHandlerEnabled(nextEnabled: boolean, source: string): boolean;
export type PressGestureConfig = PressConfig<any>;
export interface GestureHandlerAccessor {
	readonly isEnabled: boolean;
	readonly state: GestureState;
	set(updates: Partial<GestureState>): void;
	disable(): void;
	createPressGesture(config: PressGestureConfig): any;
}
export type ExternalPressOwnershipToken = object;
export declare function claimExternalPressOwnership(_debugName?: string | null): ExternalPressOwnershipToken;
export declare function releaseExternalPressOwnership(token: ExternalPressOwnershipToken | null | undefined, debugName?: string | null): void;
export declare function hasExternalPressOwnership(): boolean;
export declare function getGestureHandler(): GestureHandlerAccessor;

//# sourceMappingURL=gestureState.d.ts.map