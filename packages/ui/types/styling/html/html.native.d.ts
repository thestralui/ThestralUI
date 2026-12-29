import type { StrictDOMAnchorProps, StrictDOMButtonProps, StrictDOMImageProps, StrictDOMInputProps, StrictDOMLabelProps, StrictDOMListItemProps, StrictDOMProps, StrictDOMTextAreaProps, StrictDOMVoidProps } from './props.js';
import type { StackNonStyleProps, StackStyleBase, ThestralUIElement, ThestralUITextElement, TextNonStyleProps, TextProps, TextStylePropsBase } from '../types/types.js';
import type { ViewProps } from '../View.js';
/** regular ThestralUI non-style props win when the strict DOM contract names the same prop */
type MergeHTMLProps<DOMProps, ThestralUIProps, ThestralUINonStyleProps> = Omit<DOMProps, keyof ThestralUINonStyleProps> & ThestralUIProps;
export declare const html: {
    a: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMAnchorProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMAnchorProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    article: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    aside: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    b: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    bdi: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    bdo: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    blockquote: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    br: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMVoidProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMVoidProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    button: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMButtonProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMButtonProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    code: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    del: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    div: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    em: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    fieldset: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    footer: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    form: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    h1: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    h2: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    h3: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    h4: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    h5: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    h6: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    header: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    hr: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMVoidProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMVoidProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    i: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    img: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMImageProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMImageProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    input: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMInputProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMInputProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    ins: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    kbd: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    label: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMLabelProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMLabelProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    li: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMListItemProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMListItemProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    main: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    mark: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    nav: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    ol: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    optgroup: {
        (): never;
        displayName?: string;
    };
    option: {
        (): never;
        displayName?: string;
    };
    p: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    pre: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    s: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    section: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
    select: {
        (): never;
        displayName?: string;
    };
    span: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    strong: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    sub: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    sup: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    textarea: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMTextAreaProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMTextAreaProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    u: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>, ThestralUITextElement, MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>, TextStylePropsBase, {}>;
    ul: import("../types/types.js").ThestralUIComponent<MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>, ThestralUIElement, MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>, StackStyleBase, {}>;
};
export {};
//# sourceMappingURL=html.native.d.ts.map