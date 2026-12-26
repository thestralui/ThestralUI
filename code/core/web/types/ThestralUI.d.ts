import * as Helpers from '@thestralui/helpers';
export declare const ThestralUI: {
    Helpers: typeof Helpers;
    get mediaState(): {
        [x: string]: boolean;
        [x: number]: boolean;
    };
    get config(): import("./types.js").ThestralUIInternalConfig;
    get insertedRules(): string[];
    get allSelectors(): Record<string, string>;
    get identifierToValue(): Map<string, any>;
} | undefined;
//# sourceMappingURL=ThestralUI.d.ts.map