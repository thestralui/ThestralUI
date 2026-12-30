import * as Helpers from '../properties/index.js';
export declare const ThestralUI: {
    Helpers: typeof Helpers;
    get mediaState(): {
        [x: string]: boolean;
        [x: number]: boolean;
    };
    get config(): import("@thestralui/ui/styling/types/types").ThestralUIInternalConfig;
    get insertedRules(): string[];
    get allSelectors(): Record<string, string>;
    get identifierToValue(): Map<string, any>;
} | undefined;
//# sourceMappingURL=ThestralUI.d.ts.map