import type { RulesToInsert } from '@thestralui/contracts/styling/style-output';
export type { StyleObject } from '@thestralui/core/style/to-css/types';
export { getStyleTags } from '../server/style-tags';
export declare const HostStyleContext: import("react").Context<{
    body: {
        style?: object;
    };
    clientOnly?: boolean;
}>;
export declare function useTypography(role: 'body'): {
    style?: object;
};
export declare function useDidFinishSSR(): boolean;
export declare function insertStyleRules(rules: RulesToInsert): void;
