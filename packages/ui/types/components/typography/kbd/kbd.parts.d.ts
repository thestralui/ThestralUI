import { type GetProps } from '../../../styling/types/types.js';
declare const KbdFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: "large" | "medium" | "small" | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type KeyPlatform = 'apple' | 'pc';
type KeyOptions = {
    /** A single key or a shortcut in press order. Mod is Command on Apple and Control on PC. */
    keys?: string | readonly string[];
    /** Override the detected keyboard platform, including during server rendering. */
    platform?: KeyPlatform;
};
export type KbdProps = GetProps<typeof KbdFrame> & KeyOptions;
export declare const Kbd: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps & Omit<import("../../../styling/types/RNExclusiveTypes.js").RNTextProps, keyof import("../../../styling/types/types.js").TextNonStyleProps | keyof import("../../../styling/types/types.js").TextStylePropsBase>, keyof KeyOptions> & KeyOptions, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
    size?: "large" | "medium" | "small" | undefined;
}, keyof KeyOptions>, import("../../../styling/types/types.js").StaticConfigPublic>;
export {};
//# sourceMappingURL=kbd.parts.d.ts.map