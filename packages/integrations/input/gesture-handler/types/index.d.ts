export interface GestureHandlerConfig {
    /** use RNGH for press events on ThestralUI components (default: true) */
    pressEvents?: boolean;
    /** use RNGH for Sheet drag gestures (default: true) */
    sheet?: boolean;
}
interface GestureBinding {
    enabled: boolean;
    Gesture: unknown;
    GestureDetector: unknown;
    ScrollView: unknown;
    RootView: unknown;
}
export declare function createGestureHandler(config: GestureHandlerConfig): {
    press: GestureBinding;
    sheet: GestureBinding;
} | undefined;
export {};
//# sourceMappingURL=index.d.ts.map