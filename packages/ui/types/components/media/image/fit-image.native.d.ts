import { type ComponentProps } from 'react';
import { Image } from '../../../styling/ports/native-host.js';
export declare function fitImage(component: unknown, props: Record<string, any>): void;
export declare function NativeImage(props: ComponentProps<typeof Image>): import("react").FunctionComponentElement<Omit<import("../../../styling/types/native/index.js").ImageProps, "ref"> & {
    ref?: React.Ref<import("../../../styling/types/native/index.js").HostInstance> | undefined;
}>;
export declare function imageHost(component: React.ComponentType<any>): import("react").ComponentClass<any, any> | import("react").FunctionComponent<any> | import("../../../styling/types/native/index.js").ImageIOS;
export declare function isNativeImage(component: unknown): boolean;
export declare function IntrinsicImage(props: Record<string, unknown>): import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>;
//# sourceMappingURL=fit-image.native.d.ts.map