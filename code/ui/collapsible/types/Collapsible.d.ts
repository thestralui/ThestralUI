import { type NativeValue } from '@thestralui/core';
import type { AnimatePresenceProps } from '@thestralui/animate-presence';
import type { YStackProps } from '@thestralui/stacks';
import type { GetProps, ViewProps, ThestralUIElement } from '@thestralui/web';
import { View } from '@thestralui/web';
interface CollapsibleProps extends ViewProps {
    dir?: 'ltr' | 'rtl';
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    defaultOpen?: boolean;
    open?: boolean;
    disabled?: boolean;
    onOpenChange?(open: boolean): void;
}
type CollapsibleTriggerProps = GetProps<typeof View> & Pick<YStackProps, 'onLayout'>;
declare const CollapsibleTriggerFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
declare const CollapsibleTrigger: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & Pick<import("@thestralui/web").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, import("@thestralui/web").StaticConfigPublic>;
export interface CollapsibleContentExtraProps extends AnimatePresenceProps {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}
interface CollapsibleContentProps extends CollapsibleContentExtraProps, YStackProps {
}
declare const CollapsibleContentFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/web").StackNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
declare const CollapsibleContent: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof CollapsibleContentProps> & CollapsibleContentProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof CollapsibleContentProps>, import("@thestralui/web").StaticConfigPublic>;
declare const Collapsible: import("@thestralui/helpers").Combined<import("@thestralui/web").RefComponent<ThestralUIElement, CollapsibleProps & {
    __scopeCollapsible?: string;
} & {
    __disclosureComponent?: 'Accordion';
}>, {
    Trigger: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase> & import("@thestralui/web").StackNonStyleProps & import("@thestralui/web").WithThemeValues<Omit<import("@thestralui/web").StackStyleBase, never>> & import("@thestralui/web").WithFlatVariantValues<{}> & import("@thestralui/web").WithShorthands<import("@thestralui/web").WithThemeValues<import("@thestralui/web").StackStyleBase>> & Pick<import("@thestralui/web").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}>, "onLayout"> & {
        __scopeCollapsible?: string;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/web").StackNonStyleProps | keyof import("@thestralui/web").StackStyleBase>, import("@thestralui/web").StaticConfigPublic>;
    Content: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/web").StackNonStyleProps, keyof CollapsibleContentProps> & CollapsibleContentProps, import("@thestralui/web").StackStyleBase, Omit<{}, keyof CollapsibleContentProps>, import("@thestralui/web").StaticConfigPublic>;
}>;
export { Collapsible, CollapsibleContent, CollapsibleContentFrame, CollapsibleTrigger, CollapsibleTriggerFrame, };
export type { CollapsibleContentProps, CollapsibleProps, CollapsibleTriggerProps };
//# sourceMappingURL=Collapsible.d.ts.map