type Props = Record<string, any>;
export declare function bindPropsTransform<State>(isValidElement: (element: unknown) => element is {
    type: unknown;
}, useElementLayout: (state: State, onLayout: Props['onLayout']) => void, useResponderEvents: (state: State, props?: Props) => void): (elementType: unknown, props: Props, state: State) => {
    [x: string]: any;
} | undefined;
export declare function bindChildren<Ancestor, Views extends {
    View: unknown;
    TextAncestor?: Ancestor;
}, Result>(views: Views, use: (ancestor: Ancestor) => unknown, createOptimizedView: (children: unknown, props: Props, views: Views, isInText: boolean) => Result, isTest: () => boolean): (elementType: unknown, children: unknown, props: Props) => Result | undefined;
export {};
//# sourceMappingURL=hostHooks.d.ts.map