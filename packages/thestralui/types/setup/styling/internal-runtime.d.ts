/**
 * Private implementation boundary shared by ThestralUI workspace packages. Not public
 * API: never reexport it from `thestralui/styling`, `thestralui/styling`, `thestralui`, or
 * `@thestralui/tailwind` roots. Doing so would expose implementation details again.
 *
 * It deliberately exposes purpose-built, explicitly typed wrappers rather than raw
 * module reexports. That keeps the private declaration entry narrow and avoids
 * reconnecting the regular root barrel.
 */
import type { ComponentPropsWithRef, FunctionComponent, ReactElement, ReactNode } from 'react';
export { getStyleNonce } from '@thestralui/web/server/node/request-store';
import { checkedRuntime } from '@thestralui/ui/runtime/runtime';
import type { TagName } from '@thestralui/core/html/index';
import { getBrowserWindow } from '@thestralui/web/environment/browserMedia';
import * as browserFrames from '@thestralui/web/environment/component-frames';
import type { FrontendComponent, StyleFrontend } from '@thestralui/ui/styling/styleFrontend';
export declare const createCompiledThemeUpdateState: (values: {
    values: Record<string, string | number>;
    themes?: Record<string, Record<string, string | number>>;
}, className: string) => unknown;
export declare const htmlTemplates: {
    readonly div: ReactElement<ComponentPropsWithRef<'div'> & {
        'data-remove-scroll-container'?: boolean;
    }, string>;
    readonly span: ReactElement<unknown, string>;
    readonly select: ReactElement<unknown, string>;
};
export { DocumentMarker } from '@thestralui/web/rendering/document-marker';
export { mergeFrontendCondition, regularStyleFrontend, } from '@thestralui/ui/styling/styleFrontend';
export type * from '@thestralui/ui/styling/types/internalRuntimeTypes';
export declare const createVariables: (tokens: Record<string, any>, parentPath?: string, isFont?: boolean) => any;
export declare const parseFont: (definition: Record<string, any>) => any;
export declare const registerFontVariables: (parsedFont: any) => string[];
export declare const fixStyles: (style: Record<string, any>) => void;
export declare const getThemeCSSRules: (props: {
    config: any;
    themeName: string;
    theme: any;
    names: string[];
    hasDarkLight?: boolean;
    useMutatedVariables?: boolean;
}) => string[];
export declare const normalizeValueWithProperty: (value: any, property?: string) => any;
export declare const proxyThemeToParents: (themeName: string, theme: any) => any;
export declare const ensureThemeVariable: (theme: any, key: string) => void;
export declare const copyAuthoredThemeScheme: <T>(target: T, source: any) => T;
export declare const transformsToString: (transforms: object[]) => string;
export declare const styleToCSS: (style: Record<string, any>) => void;
export declare const useThemeWithState: (props: any, isRoot?: boolean, forThemeView?: boolean) => [any, any];
export declare const plainValueToPayload: (value: unknown, property: string) => string | null;
export declare const createThestralUI: (config: any) => any;
export declare const setupHooks: {
    (next: Record<string, any>): void;
    (): {
        presentationContext?: object;
    } | undefined;
};
type RuntimeProviderConfig = {
    parsed: boolean;
    themes: Record<string, object>;
    settings: {
        disableSSR?: boolean;
    };
    getCSS(): string;
};
type RuntimeProviderProps = {
    className?: string;
    defaultTheme?: string | null;
    disableInjectCSS?: boolean;
    insets?: {
        top: number;
        right: number;
        bottom: number;
        left: number;
    };
    isSubtreeRoot?: boolean;
} & ({
    config: RuntimeProviderConfig;
    children?: ReactNode;
} | {
    config?: undefined;
    children: ReactNode;
});
declare const requestFrame: typeof browserFrames.requestFrame;
declare const cancelFrame: typeof browserFrames.cancelFrame;
type ViewHost = {
    view: typeof getBrowserWindow;
    requestFrame: typeof requestFrame;
    cancelFrame: typeof cancelFrame;
    getOverlayRuntime(): Pick<ReturnType<typeof checkedRuntime>, 'overlay' | 'systemUi' | 'presentationContext'>;
};
export declare const ThestralUIProvider: FunctionComponent<RuntimeProviderProps> & ViewHost & {
    getSheetGestures(): object;
};
export declare function createFrontendStyled(frontend: StyleFrontend): (ComponentIn: any, optionsOrBaseClassName?: any, configOrOptions?: any, maybeConfig?: any) => FrontendComponent;
type SelectHosts = {
    option: FunctionComponent<{
        value: string;
        children?: ReactNode;
    }>;
    optgroup: FunctionComponent<{
        label: string;
        children?: ReactNode;
    }>;
};
type FrontendViews = {
    View: FrontendComponent;
    Text: FrontendComponent;
};
export declare function createFrontendViews(frontend: 'host'): ViewHost;
export declare function createFrontendViews(frontend: 'select'): SelectHosts;
/**
 * Distinct View/Text component objects carrying `frontend`. The regular singletons
 * are untouched: only their static configuration is shared, and `createComponent`
 * does not mutate the config it receives.
 */
export declare function createFrontendViews(frontend: StyleFrontend): FrontendViews;
/** the tags `createFrontendHTML` builds, which is every tag of the DOM contract */
export type FrontendHTMLTag = TagName;
/**
 * The DOM contract's elements rebuilt on another style frontend: same tags, same
 * element defaults, same runtime, only the authoring syntax differs. Mirrors
 * `createFrontendViews`, and is safe for the same reason: the regular singletons
 * keep their own config objects and `createComponent` never mutates one.
 */
export declare function createFrontendHTML(frontend: StyleFrontend): Record<FrontendHTMLTag, FrontendComponent>;
export { androidMediaSize } from '../platform/ui/styling/androidMediaSize.js';
export { registerNativeControlLabel, useNativeControlLabel, } from '@thestralui/ui/behaviors/accessibility/nativeControlLabels';
export { useKeyboardTarget, type TargetKey } from '../platform/web/input/keyboardTarget.js';
import { type ChoiceInputProps } from '@thestralui/web/system-ui/choiceInput';
export declare const ChoiceInput: FunctionComponent<ChoiceInputProps>;
export declare const listenForReset: (input: HTMLInputElement | HTMLSelectElement, reset: (event: Event) => void) => (() => void) | undefined;
//# sourceMappingURL=internal-runtime.d.ts.map