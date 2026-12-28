export type Edge = 'top' | 'right' | 'bottom' | 'left';
export declare function expandWebSafeArea(key: string, _direction?: unknown, _insets?: Record<Edge, number> | null): Array<[string, string]> | undefined;
export declare function expandNativeSafeArea(key: string, direction: unknown, insets: Record<Edge, number> | null | undefined, isRTL: boolean, fallback: (edge: Edge) => number): Array<[string, number]> | undefined;
//# sourceMappingURL=safeArea.d.ts.map