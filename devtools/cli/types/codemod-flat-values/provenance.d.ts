import { type CallExpression, type JsxOpeningElement, type JsxSelfClosingElement } from 'ts-morph';
export declare function createProvenance(): {
    isThestralUIElement: (opening: JsxOpeningElement | JsxSelfClosingElement) => boolean;
    isThestralUIStyledCall: (call: CallExpression) => boolean;
    isThestralUIStyleCall: (call: CallExpression) => boolean;
};
//# sourceMappingURL=provenance.d.ts.map