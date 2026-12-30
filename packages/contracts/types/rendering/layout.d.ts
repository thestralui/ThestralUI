export type LayoutValue = {
    x: number;
    y: number;
    width: number;
    height: number;
    pageX: number;
    pageY: number;
};
export type MeasureInWindowCb = (x: number, y: number, width: number, height: number) => void;
export type MeasureCb = (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void;
export type WindowLayout = {
    pageX: number;
    pageY: number;
    width: number;
    height: number;
};
export interface LayoutEvent {
    nativeEvent: {
        layout: LayoutValue;
        target: unknown;
    };
    timeStamp: number;
}
/** React owns the active callback and disable key. The host owns observation. */
export interface LayoutObserver {
    suspendLayout(key: string): () => void;
    observeLayout(host: unknown, subscription: {
        onLayout: (event: LayoutEvent) => void;
        disableKey: string;
    }): () => void;
}
export interface Layout<Host = unknown> {
    measureNode(node: Host, relativeTo?: Host | null): Promise<LayoutValue | null>;
    registerLayoutNode(node: Host, onChange: () => void, disableKey?: string): () => void;
    observeVisibility(node: Host, onChange: (visible: boolean) => void): () => void;
    observeSheetRows(node: Host): void | (() => void);
    compareOrder(a: Host, b: Host): number;
    measureText(node: Host, text: string): {
        width: number;
        height: number;
    };
    scrollTo(node: Host, x: number, y: number, animated: boolean): void;
}
//# sourceMappingURL=layout.d.ts.map