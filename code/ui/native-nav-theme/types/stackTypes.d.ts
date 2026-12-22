import type { SFSymbol } from 'sf-symbols-typescript';
import type { ReactElement } from 'react';
export interface NavigationAction {
    id: string;
    label: string;
    systemImage?: SFSymbol;
    /** Compact action artwork on drawn platforms. The accessible name remains the full label. */
    icon?: ReactElement;
    /** A portrait URL and initials for its loading or unavailable state. */
    portrait?: {
        uri?: string;
        initials: string;
        cornerRadius?: number;
        size?: number;
    };
    /** Native bar button with leading artwork and an optional second line. */
    content?: {
        title: string;
        subtitle?: string;
        imageURI: string;
        imageSize: number;
        /** An explicit width, or UIKit's fitting width when omitted. */
        width?: number;
        /** Lower bound for UIKit's fitting width when the item has no explicit width. */
        minWidth?: number;
        disclosure?: boolean;
        material?: 'plain' | 'glass';
        /** An authored tint for the system glass plate behind the artwork and value. */
        materialTint?: string;
        /** Title ink over a branded material. */
        foregroundColor?: string;
    };
    /** A system symbol with stable ink during contact on a locally tinted glass circle. */
    symbolGlass?: {
        diameter: number;
        pointSize: number;
        tint: string;
        foregroundColor: string;
    };
    /** Visible contents of a value pill. The label remains its spoken name. */
    value?: string;
    /** Use the footnote role for a compact numeric value in a crowded header. */
    compactValue?: boolean;
    /** Let UIKit render the header action directly on the navigation bar. */
    hidesSharedBackground?: boolean;
    onPress: () => void;
    disabled?: boolean;
    selected?: boolean;
    expanded?: boolean;
}
export interface NavigationMenu {
    disabled?: boolean;
    selected?: boolean;
    id: string;
    label: string;
    systemImage?: SFSymbol;
    /** Show the selected title in a single system glass menu button on iOS. */
    material?: 'glass';
    /** Attach the disclosure to the actionable line in a two-line header. */
    disclosureLine?: 'title' | 'subtitle';
    actions: readonly NavigationAction[];
}
/** A control with its own background, menu and accessibility activation. */
export interface NavigationControl {
    id: string;
    control: ReactElement;
}
export type NavigationItem = NavigationAction | NavigationMenu | NavigationControl;
export interface NavigationBarProps {
    title: string;
    /** Android top clearance in dp. The safe-area provider's inset always takes precedence when larger. */
    minimumTopInset?: number;
    /** Localized route name for the system history menu when a media header has no visible title. */
    historyTitle?: string;
    subtitle?: string;
    titleMenu?: NavigationMenu;
    titleAlignment?: 'leading' | 'center';
    /** Override the compact bar surface and type for a branded section. */
    backgroundColor?: string;
    foregroundColor?: string;
    titleRole?: 'title' | 'label' | 'eyebrow';
    /** Content placement requests the platform's large title style in native mode. */
    titlePlacement?: 'bar' | 'content';
    largeTitle?: boolean;
    leading?: readonly NavigationItem[];
    trailing?: readonly NavigationItem[];
    /** Hide the system back item when the section supplies its own leading navigation. */
    hideBackButton?: boolean;
    /** Opt in to the compact back affordance for a pushed iOS route. */
    backButtonDisplayMode?: 'minimal';
    /** On iOS this supplies a close action only for a route with no navigation history. */
    back?: NavigationAction;
}
export interface NavigationToolbarProps {
    /** Remove the toolbar and its hit surface while the route presents an overlay. */
    hidden?: boolean;
    /** Each array is a group of adjacent bar items. */
    groups: readonly (readonly NavigationItem[])[];
}
export interface NavigationSearchFieldProps {
    value: string;
    onChangeText: (text: string) => void;
    label: string;
    placeholder?: string;
    autoFocus?: boolean;
    autoCorrect?: boolean;
    spellCheck?: boolean;
    /** Set the system submit key without changing the search delegate action. */
    submitKey?: 'return' | 'search';
    /** Keep a dedicated search row beneath the title on iOS and Android. */
    placement?: 'integrated' | 'stacked';
    hideWhenScrolling?: boolean;
    obscureBackground?: boolean;
    /** Android stacked row surface around the editor, for continuity with a branded header. */
    backgroundColor?: string;
    /** Android dismiss action ink on the stacked row surface. */
    foregroundColor?: string;
    /** A secondary command inside the search field. */
    accessory?: Pick<NavigationAction, 'id' | 'label' | 'systemImage' | 'onPress'> & {
        /** Draw at the supplied logical size to follow the command label on Android. */
        icon?: ReactElement | ((size: number) => ReactElement);
    };
    dismissLabel?: string;
    dismissTestID?: string;
    /** Blur when the surrounding search scope changes. */
    dismissOnChange?: string | number;
    onFocusChange?: (focused: boolean) => void;
    onSubmit?: (text: string) => void;
    testID?: string;
}
//# sourceMappingURL=stackTypes.d.ts.map