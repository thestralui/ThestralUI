import { type ReactNode, type Ref } from 'react';
import type { DOMImageProps, DOMTextInputProps, DOMTextProps, DOMViewProps } from './contract.js';
export declare function createFrames({ renderDOMView, renderDOMText, renderDOMImage, renderDOMTextInput, createDOMRefCallback, }: {
    renderDOMView: (props: DOMViewProps) => React.ReactElement;
    renderDOMText: (props: DOMTextProps) => React.ReactElement;
    renderDOMImage: (props: DOMImageProps) => React.ReactElement;
    renderDOMTextInput: (props: DOMTextInputProps) => React.ReactElement;
    createDOMRefCallback: (ref: Ref<unknown>, tag: string, viewportScale: number) => React.RefCallback<unknown>;
}, useDimensions: () => {
    width: number;
}, unitlessNumberProperties: ReadonlySet<string>): {
    DOMViewportProvider: ({ children, viewportWidth, }: {
        children?: ReactNode;
        viewportWidth: number;
    }) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    useViewportScale_DO_NOT_USE: () => {
        scale: number;
    };
    DOMView: (props: DOMViewProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMText: (props: DOMTextProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMImage: (props: DOMImageProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMTextInput: (props: DOMTextInputProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMRuntimeView: (props: DOMViewProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMRuntimeText: (props: DOMTextProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMRuntimeImage: (props: DOMImageProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    DOMRuntimeTextInput: (props: DOMTextInputProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
};
//# sourceMappingURL=frames.d.ts.map