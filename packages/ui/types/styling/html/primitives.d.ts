type Frames = ReturnType<typeof import('./frames.js').createFrames>;
type Primitives = Pick<Frames, 'DOMImage' | 'DOMText' | 'DOMTextInput' | 'DOMView'>;
export declare function bindStylingHtmlPrimitives(host: Primitives): void;
export declare function DOMImage(props: Parameters<Frames['DOMImage']>[0]): import("react").FunctionComponentElement<import("./contract.js").DOMImageProps>;
export declare function DOMText(props: Parameters<Frames['DOMText']>[0]): import("react").FunctionComponentElement<import("./contract.js").DOMViewProps>;
export declare function DOMTextInput(props: Parameters<Frames['DOMTextInput']>[0]): import("react").FunctionComponentElement<import("./contract.js").DOMTextInputProps>;
export declare function DOMView(props: Parameters<Frames['DOMView']>[0]): import("react").FunctionComponentElement<import("./contract.js").DOMViewProps>;
export {};
//# sourceMappingURL=primitives.d.ts.map