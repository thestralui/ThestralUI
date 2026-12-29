import type { ReactNode } from 'react';
import type { StyleObject } from '../types.js';
export type RulesToInsert = Record<string, StyleObject>;
export interface StyleRules {
    shouldInsertStyleRules(identifier: string): boolean;
    insertStyleRules(rules: RulesToInsert): void;
    registerLiveRules(identifier: string, rules: string[]): () => void;
    claimThemeClass(name: string): () => void;
    getStyleTags(styles: StyleObject[]): ReactNode;
}
export interface StyleOutput<Color> {
    rules?: StyleRules;
    systemColor(name: string, fallback: Color): Color;
}
//# sourceMappingURL=style-output.d.ts.map