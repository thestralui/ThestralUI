/** The same leaf is present in server, application and optimized dependency graphs.
 * Acquiring a runtime is lazy. Importing a component doesn't install a realm slot.
 */
export interface Runtime<Config> {
    version: 1;
    requestFrame?: (run: () => void) => number;
    config?: Config;
    evaluationConfig?: Config;
    warned?: boolean;
    pending?: ReturnType<typeof setTimeout>;
    configuredBy?: WeakSet<object>;
    dev?: {
        visualizer?: boolean | {
            key?: string;
            delay?: number;
        };
    };
    nativeStyleSetup?: object;
    nativeStyles?: {
        dispose(): void;
    };
    nativeHosts?: {
        dispose(): void;
    };
    nativeBridgeIds?: WeakMap<object, number>;
    themeContext?: object;
    configContext?: object;
    menuContext?: object;
    presentationContext?: object;
    systemUi?: {
        nativeDesign?: boolean;
        sameStyleGlass?: object;
        menus?: object;
        burnt?: object;
        toasts?: {
            dispose(): void;
        };
        toastNative?: {
            next: number;
            indicator?: object;
        };
    };
    overlay?: {
        portal?: object;
        popovers?: Set<(open: boolean) => void>;
        tooltips?: Set<(open: boolean) => void>;
    };
    motion?: unknown;
    styling?: object;
    classes?: WeakMap<object, Record<string, string>>;
    originals?: WeakMap<object, Record<string, unknown>>;
    tokens?: object;
    controls?: object;
    input?: {
        pointer?: object;
        web?: {
            release?(): void;
        };
        gestures?: {
            config?: object;
            press: {
                enabled: boolean;
                Gesture: unknown;
                GestureDetector: unknown;
                ScrollView: unknown;
                RootView: unknown;
            };
            sheet?: object;
            ownership?: object;
            freeze?: {
                frozen: true;
                enabled: boolean;
                warned: boolean;
            };
        };
    };
    media?: {
        unlisten(): void;
    };
    queries?: object;
    matches?: object;
    safeArea?: object;
    matchMedia?: (query: string) => unknown;
    disableMediaTouch?: boolean;
    themes?: object;
    profile?: ((parts: TemplateStringsArray, ...args: unknown[]) => void) & {
        print(): void;
    };
    willPrint?: boolean;
    dispose?: () => void;
}
export declare const currentRuntime: <Config = unknown>() => Runtime<Config> | undefined;
export declare const runtimeState: <Config = unknown>() => Runtime<Config>;
export declare function checkedRuntime<Config = unknown>(): Runtime<Config>;
export declare function getRuntime<Config = unknown>(): Runtime<Config> & {
    dispose(): void;
};
export declare function getGestures(): NonNullable<NonNullable<Runtime<unknown>['input']>['gestures']>;
//# sourceMappingURL=runtime.d.ts.map