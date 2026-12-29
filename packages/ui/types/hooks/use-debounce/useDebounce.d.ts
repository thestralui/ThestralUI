type DebounceSettings = {
    leading?: boolean;
};
export declare function useDebounce<A extends (...args: any) => any | undefined | null, DebouncedFn extends A & {
    cancel: () => void;
}>(fn: A, wait: number, options?: DebounceSettings, mountArgs?: any[]): DebouncedFn;
/**
 * Returns a value once it stops changing after "amt" time.
 * Note: you may need to memo or this will keep re-rendering
 */
export declare function useDebounceValue<A>(val: A, amt?: number): A;
export {};
//# sourceMappingURL=useDebounce.d.ts.map