type ExpandedValue<Key extends string, Props extends object> = Props extends unknown ? Key extends keyof Props ? Extract<Props[Key], null | undefined> extends never ? Props[Key] | (string extends keyof Props ? undefined : never) : Props[keyof Props] | undefined : unknown : never;
export declare function getExpandedShorthand<Key extends string = string, Props extends object = object>(propKey: Key, props: Props): ExpandedValue<Key, Props>;
export {};
//# sourceMappingURL=getExpandedShorthands.d.ts.map