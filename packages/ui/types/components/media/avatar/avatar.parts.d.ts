import type { GetProps, ThestralUIElement } from '../../../styling/types/types.js';
import type { Scope } from '../../../hooks/create-context/index.js';
import type { ImageProps } from '../image/index.js';
declare const createAvatarScope: import("../../../hooks/create-context/index.js").CreateScope;
type ImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';
type AvatarImageProps = Partial<ImageProps> & {
    onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
};
declare const AvatarImage: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, AvatarImageProps>;
export declare const AvatarFallbackFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
type AvatarFallbackExtraProps = {
    /** The delay in milliseconds before the fallback renders. */
    delay?: number;
};
type AvatarFallbackProps = GetProps<typeof AvatarFallbackFrame> & AvatarFallbackExtraProps;
declare const AvatarFallback: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeAvatar" | "delay"> & AvatarFallbackExtraProps & {
    __scopeAvatar?: Scope;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeAvatar" | "delay">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const AvatarFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    circular?: boolean | undefined;
    size?: number | import("../../../styling/types/types.js").Size | undefined;
    transparent?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic & {
    memo: true;
}>;
type AvatarProps = GetProps<typeof AvatarFrame>;
/**
 * @summary A component that displays an image or a fallback icon.
 * @see — Docs https://github.com/roopism/thestralUI
 *
 * @example
 * ```tsx
 * <Avatar circular size="10">
 *  <Avatar.Image
 *    aria-label="Cam"
 *    src="https://images.unsplash.com/photo-1548142813-c348350df52b?&w=150&h=150&dpr=2&q=80"
 *  />
 *  <Avatar.Fallback backgroundColor="blue-10" />
 * </Avatar>
 * ```
 */
declare const Avatar: import("../../../styling/withStaticProperties.js").Combined<import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, import("../../../styling/types/types.js").GetFinalProps<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    circular?: boolean | undefined;
    size?: number | import("../../../styling/types/types.js").Size | undefined;
    transparent?: boolean | undefined;
}>>, {
    Image: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, AvatarImageProps>;
    Fallback: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "__scopeAvatar" | "delay"> & AvatarFallbackExtraProps & {
        __scopeAvatar?: Scope;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "__scopeAvatar" | "delay">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export { createAvatarScope, Avatar, AvatarImage, AvatarFallback };
export type { AvatarProps, AvatarImageProps, AvatarFallbackProps };
//# sourceMappingURL=avatar.parts.d.ts.map