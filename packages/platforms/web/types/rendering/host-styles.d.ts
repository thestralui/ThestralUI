import type { RulesToInsert } from '@thestralui/contracts/styling/style-output';
import type { StyleObject } from '@thestralui/core/style/to-css/types';
export type { StyleObject };
export { getStyleTags, getCachedStyleTag } from '@thestralui/web/server/style-tags';
export declare let useTypography: (role: 'body') => {
    style?: object;
};
export declare let useDidFinishSSR: () => boolean;
export declare let hostAtomicStyles: (style: Record<string, unknown>) => StyleObject[];
export declare function bindHostStyles(host: {
    useTypography: typeof useTypography;
    useDidFinishSSR: typeof useDidFinishSSR;
    hostAtomicStyles: typeof hostAtomicStyles;
}): void;
export declare function insertStyleRules(rules: RulesToInsert): void;
//# sourceMappingURL=host-styles.d.ts.map