/** The same leaf is present in server, application and optimized dependency graphs.
 * Acquiring a runtime is lazy. Importing a component doesn't install a realm slot.
 */
export interface Runtime<Config> {
    version: 1;
    config?: Config;
    evaluationConfig?: Config;
    warned?: boolean;
    pending?: boolean;
    motion?: unknown;
    styling?: object;
    classes?: WeakMap<object, Record<string, string>>;
    originals?: WeakMap<object, Record<string, unknown>>;
    tokens?: object;
    input?: {
        release?(): void;
    };
    media?: {
        unlisten(): void;
    };
    queries?: object;
    themes?: object;
    profile?: ((parts: TemplateStringsArray, ...args: unknown[]) => void) & {
        print(): void;
    };
    willPrint?: boolean;
    avoidTracking?: boolean;
    dispose: () => void;
}
export declare function getRuntime<Config = unknown>(): Runtime<Config>;
//# sourceMappingURL=runtime.d.ts.map