import { type NativeValue } from '@thestralui/core';
import { Collapsible } from '@thestralui/collapsible';
import type { GetProps, GetRef, ThestralUIElement } from '@thestralui/core';
import { View } from '@thestralui/core';
import { H1 } from '@thestralui/text';
import * as React from 'react';
type Direction = 'ltr' | 'rtl';
type ScopedProps<P> = P & {
    __scopeAccordion?: string;
};
type AccordionElement = AccordionImplMultipleElement | AccordionImplSingleElement;
interface AccordionSingleProps extends AccordionImplSingleProps {
    type: 'single';
}
interface AccordionMultipleProps extends AccordionImplMultipleProps {
    type: 'multiple';
}
type AccordionImplSingleElement = AccordionImplElement;
interface AccordionImplSingleProps extends AccordionImplProps {
    /**
     * The controlled stateful value of the accordion item whose content is expanded.
     */
    value?: string;
    /**
     * The value of the item whose content is expanded when the accordion is initially rendered. Use
     * `defaultValue` if you do not need to control the state of an accordion.
     */
    defaultValue?: string;
    /**
     * The callback that fires when the state of the accordion changes.
     */
    onValueChange?(value: string): void;
    /**
     * Whether an accordion item can be collapsed after it has been opened.
     * @default false
     */
    collapsible?: boolean;
}
type AccordionImplMultipleElement = AccordionImplElement;
interface AccordionImplMultipleProps extends AccordionImplProps {
    /**
     * The controlled stateful value of the accordion items whose contents are expanded.
     */
    value?: string[];
    /**
     * The value of the items whose contents are expanded when the accordion is initially rendered. Use
     * `defaultValue` if you do not need to control the state of an accordion.
     */
    defaultValue?: string[];
    /**
     * The callback that fires when the state of the accordion changes.
     */
    onValueChange?(value: string[]): void;
}
type AccordionImplElement = ThestralUIElement;
type PrimitiveDivProps = GetProps<typeof View>;
interface AccordionImplProps extends PrimitiveDivProps {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /**
     * Whether or not an accordion is disabled from user interaction.
     *
     * @defaultValue false
     */
    disabled?: boolean;
    /**
     * The layout in which the Accordion operates.
     * @default vertical
     */
    orientation?: React.AriaAttributes['aria-orientation'];
    /**
     * The language read direction.
     */
    dir?: Direction;
    /**
     *  The callback that fires when the state of the accordion changes. for use with `useAccordion`
     * @param selected - The values of the accordion items whose contents are expanded.
     */
    control?(selected: string[]): void;
}
type CollapsibleProps = React.ComponentPropsWithoutRef<typeof Collapsible>;
interface AccordionItemProps extends Omit<CollapsibleProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'native' | '__disclosureComponent'> {
    /**
     * Whether or not an accordion item is disabled from user interaction.
     *
     * @defaultValue false
     */
    disabled?: boolean;
    /**
     * A string value for the accordion item. All items within an accordion should use a unique value.
     */
    value: string;
}
type PrimitiveHeading3Props = React.ComponentPropsWithoutRef<typeof H1>;
type AccordionHeaderProps = PrimitiveHeading3Props & Pick<GetProps<typeof View>, 'onLayout'>;
declare const AccordionTriggerFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AccordionTrigger = GetRef<typeof AccordionTriggerFrame>;
type AccordionTriggerProps = GetProps<typeof AccordionTriggerFrame>;
/**
 * `AccordionTrigger` is the trigger that toggles the collapsed state of an `AccordionItem`. It
 * should always be nested inside of an `AccordionHeader`.
 */
declare const AccordionTrigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & {
    __scopeAccordion?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export declare function withAccordionTriggerSkin(DrawnTrigger: typeof AccordionTrigger): import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & {
    __scopeAccordion?: string;
}, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
    __scopeCollapsible?: string;
}, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & {
    __scopeAccordion?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
declare const AccordionContentFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").StackNonStyleProps, keyof import("@thestralui/collapsible").CollapsibleContentProps> & import("@thestralui/collapsible").CollapsibleContentProps, import("@thestralui/core").StackStyleBase, Omit<{}, keyof import("@thestralui/collapsible").CollapsibleContentProps>, import("@thestralui/core").StaticConfigPublic>;
type AccordionContentProps = GetProps<typeof AccordionContentFrame>;
declare const Accordion: import("@thestralui/helpers").Combined<import("@thestralui/compose-refs").RefComponent<AccordionElement, ScopedProps<AccordionMultipleProps | AccordionSingleProps>>, {
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
        __scopeCollapsible?: string;
    }, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/core").StackNonStyleProps, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & import("@thestralui/core").StackNonStyleProps & import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>> & Pick<import("@thestralui/core").GetFinalProps<import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}>, "onLayout"> & {
        __scopeCollapsible?: string;
    }, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & {
        __scopeAccordion?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<Omit<{}, "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, "__scopeAccordion" | "__scopeCollapsible" | "onLayout" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Header: import("@thestralui/compose-refs").RefComponent<import("@thestralui/core").ThestralUITextElement, AccordionHeaderProps>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").StackNonStyleProps, keyof import("@thestralui/collapsible").CollapsibleContentProps> & import("@thestralui/collapsible").CollapsibleContentProps, "__scopeAccordion" | keyof import("@thestralui/collapsible").CollapsibleContentProps> & Omit<Omit<import("@thestralui/core").StackNonStyleProps, keyof import("@thestralui/collapsible").CollapsibleContentProps> & import("@thestralui/collapsible").CollapsibleContentProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{}, keyof import("@thestralui/collapsible").CollapsibleContentProps>> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/collapsible").CollapsibleContentProps> & {
        __scopeAccordion?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<Omit<{}, keyof import("@thestralui/collapsible").CollapsibleContentProps>, "__scopeAccordion" | keyof import("@thestralui/collapsible").CollapsibleContentProps>, import("@thestralui/core").StaticConfigPublic>;
    Item: import("@thestralui/compose-refs").RefComponent<import("@thestralui/react-native-types").ViewInstance | (HTMLElement & import("@thestralui/core").ThestralUIElementMethods), ScopedProps<AccordionItemProps>>;
    HeightAnimator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, {}>;
}>;
export { Accordion };
export type { AccordionContentProps, AccordionHeaderProps, AccordionItemProps, AccordionMultipleProps, AccordionSingleProps, AccordionTriggerProps, };
//# sourceMappingURL=Accordion.d.ts.map