import { type TokenCategory } from './registry';
import { type DiagnoseStyleValueOptions } from './toolingDiagnostics';
import { type ModifierKind } from '../parse/valueTypes';
export type StyleValueAnnotationKind = 
/** a registered clause modifier (`hover`, `sm`, `dark`, `@md`) */
'modifier'
/** a candidate that resolves to a configured token or theme value */
 | 'token'
/** a style keyword the grammar accepts for the target property, or a CSS-wide keyword */
 | 'keyword'
/** an ident or hex color the config does not resolve; passes through as CSS */
 | 'identifier';
export interface StyleValueAnnotation {
    kind: StyleValueAnnotationKind;
    /** character span within the authored value */
    start: number;
    end: number;
    text: string;
    /** the clause modifier chain owning this slot; empty for the base value */
    modifiers?: readonly string[];
    /** for kind `modifier` */
    modifierKind?: ModifierKind;
    /** for kind `token`: the category binding it to the target property */
    tokenCategory?: TokenCategory;
    /** the resolved target property, when the candidate or keyword targets it */
    property?: string;
    /** authored color opacity suffix percentage */
    opacity?: number;
}
/**
 * Classifies every meaningful span in one authored value. Works on partially
 * invalid values too: whatever the parser could segment gets annotated, so
 * hover and colors keep working while the author types.
 */
export declare function annotateStyleValue(property: string, input: string, options: DiagnoseStyleValueOptions): readonly StyleValueAnnotation[];
