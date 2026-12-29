import type { ElementType, Ref } from 'react';
import { clickFromPress, errorFromImage, keyFromKeyPress, loadFromImage, textEntryChange } from './adapters.js';
type HostProps = Record<string, unknown> & {
    __textMetrics?: unknown;
};
type DOMViewProps = HostProps & {
    onClick?: Parameters<typeof clickFromPress>[0];
};
type DOMTextProps = DOMViewProps;
type DOMImageProps = DOMViewProps & {
    onLoad?: Parameters<typeof loadFromImage>[0];
    onError?: Parameters<typeof errorFromImage>[0];
};
type DOMTextInputProps = HostProps & {
    onChange?: Parameters<typeof textEntryChange>[0];
    onInput?: Parameters<typeof textEntryChange>[1];
    onKeyDown?: Parameters<typeof keyFromKeyPress>[0];
};
type NativeHosts = Record<'Text' | 'TextInput' | 'View' | 'Image' | 'Pressable', ElementType>;
type RectConstructor = new (x: number, y: number, width: number, height: number) => object;
export declare function createHTMLHosts(native: NativeHosts, readRect: () => RectConstructor | undefined): {
    createDOMRefCallback: (ref: Ref<unknown>, tag: string, viewportScale: number) => (instance: object | null) => void | (() => void);
    renderDOMView: (resolved: DOMViewProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    renderDOMText: (resolved: DOMTextProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    renderDOMImage: (resolved: DOMImageProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
    renderDOMTextInput: (resolved: DOMTextInputProps) => import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
};
export {};
//# sourceMappingURL=nativeHosts.d.ts.map