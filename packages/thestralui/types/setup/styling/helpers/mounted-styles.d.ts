import type { NativeViewStateUpdate, NativeStyleEngine } from '@thestralui/contracts/styling/mounted-styles';
/**
 * CSS-shaped Input color styles lower back to React Native TextInput props.
 * Keeping this table beside native color processing makes the runtime and
 * compiler use one RN compatibility boundary after token resolution.
 */
export declare const nativeTextInputColorProps: Readonly<Record<string, string>>;
/** drops CSS values Fabric cannot accept; state tables use null to clear lower layers */
export declare function normalizeNativeStyle(style: Record<string, unknown>, reset?: boolean): Record<string, unknown>;
export declare function createViewStateBatch(readEngine: () => NativeStyleEngine | null): {
    reset(): void;
    setNativeStyleEngineFlushListener: (cb: ((entries: NativeViewStateUpdate[]) => void) | null) => void;
    queueNativeViewState: (entry: NativeViewStateUpdate) => void;
    supersedeNativeViewStates: (id: number) => void;
};
//# sourceMappingURL=mounted-styles.d.ts.map