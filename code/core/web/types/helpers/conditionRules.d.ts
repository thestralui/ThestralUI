export type ConditionModifier = [
    name: string,
    kind: number,
    rank: number,
    selectorOrQuery?: string,
    groupOrSize?: string,
    containerName?: string,
    platformActive?: boolean
];
type Pseudo = {
    hover?: boolean;
    press?: boolean;
    focus?: boolean;
    focusVisible?: boolean;
    focusWithin?: boolean;
    pressIn?: boolean;
    disabled?: boolean;
};
type Layout = {
    width: number;
    height: number;
};
type Group = {
    pseudo?: Pseudo;
    media?: Record<string, boolean>;
    layout?: Layout;
};
type ComponentState = Pseudo & {
    group?: Record<string, Group>;
    unmounted?: boolean | 'should-enter';
};
type ConditionState = {
    componentState: ComponentState;
    flatShouldDoClasses?: boolean;
    flatMediaState?: Record<string, boolean | undefined>;
    flatMediaKeys?: Set<string>;
    flatThemeName?: string;
    flatGroupContext?: Record<string, {
        state: Group;
    }> | null;
    flatGroupKeys?: Set<string>;
    flatGroupMedia?: Set<string>;
    flatStateKeys?: Set<string>;
    staticConfig: {
        ownsNativePress?: string;
    };
    props: Record<string, any>;
    viewProps: Record<string, any>;
    styleProps: {
        isExiting?: boolean;
    };
};
type ConditionInputs<State> = {
    resolve: (state: State, authored: string) => ConditionModifier | null;
    mediaKeyMatch: (key: string, bounds: Layout) => boolean;
    native: boolean;
    css?: typeof appendConditionCSS;
    debug: boolean;
    warnGroup?: (containerName: string, size: string) => void;
};
/**
 * Fold one contribution into whatever a frontend already collected for the same
 * property. A value already present becomes the `default` arm, so
 * `ring-2 hover:ring-4` reads as `{ default, hover }`, and a later unconditional
 * `ring-8` restates that `default` without dropping the `hover` arm.
 *
 * Both class-walk sinks use this: the one in `getSplitStyles` and the one the
 * Tailwind frontend runs when it composes a class string statically.
 */
export declare function mergeFrontendCondition(previous: unknown, value: unknown, condition: string | undefined): unknown;
export type Condition = [
    value: number,
    platformRank: number,
    key: string,
    selector: string,
    theme: string,
    wrappers: string[],
    atoms: string[],
    ranks: number[]
] & {
    problem?: string;
};
export declare const conditionValue = 0;
export declare const conditionKey = 2;
export declare const conditionSelector = 3;
export declare const conditionTheme = 4;
export declare const conditionWrappers = 5;
export declare const conditionExitFlag = 8;
export declare const conditionResolvedFlag = 16;
export declare const conditionPlatformPseudoFlag = 32;
export declare function createCondition(parent?: Condition | null): Condition;
export declare function setConditionUnresolved(condition: Condition, debug: boolean, name?: string): void;
export declare function appendConditionCSS(condition: Condition, modifier: ConditionModifier, viewProps?: ConditionState['viewProps']): void;
/** resolve a colon-joined condition text (an object key) into the cursor */
export declare function resolveConditionText<State extends ConditionState>(inputs: ConditionInputs<State>, state: State, condition: Condition, text: string): void;
/** pack the accumulated cursor into the condition number, enforcing depth */
export declare function commitCondition(condition: Condition, onOverflow?: (depth: number, key: string) => never): number;
export {};
//# sourceMappingURL=conditionRules.d.ts.map