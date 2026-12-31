import type { Focus } from '@thestralui/contracts/overlay/focus';
import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls';
import type { ImageRequests } from './device-image-requests.js';
import { type ReactNode } from 'react';
type Labels = {
    register(id: string, text: string): () => void;
    subscribe(id: string, update: () => void): () => void;
    read(id: string): string | undefined;
    dispose(): void;
};
interface NativeHost {
    labels: Labels;
    focus: Pick<Focus, 'registerFocusable' | 'unregisterFocusable' | 'focusFocusable'> & {
        dispose(): void;
    };
    bridge: BridgeOwner;
    readonly images: ImageRequests;
}
export declare function createNativeHosts(create: (root: boolean) => NativeHost): {
    Context: import("react").Context<NativeHost | undefined>;
    fallback: NativeHost;
    create: (root: boolean) => NativeHost;
    mount(host: NativeHost): () => void;
    dispose(): void;
};
export declare function nativeHosts(): ReturnType<typeof createNativeHosts>;
export declare function useNativeHost(): NativeHost;
export declare function NativeHostRoot({ children }: {
    children: ReactNode;
}): string | number | bigint | boolean | import("react").FunctionComponentElement<import("react").ProviderProps<NativeHost | undefined>> | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | null | undefined;
export {};
//# sourceMappingURL=control-labels.d.ts.map