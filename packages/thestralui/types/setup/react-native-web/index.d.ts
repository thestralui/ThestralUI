export * from '@thestralui/web/input/responder/index';
export { usePressEvents } from '@thestralui/web/input/pressable-hook/index';
import type { PressResponderConfig as PressConfig } from '@thestralui/web/input/pressable-hook/index';
import type * as Hosts from './Hosts.js';
import * as Browser from '@thestralui/web/react-native-compat/index';
import type { PanResponderConfig } from '@thestralui/web/input/pan/index';
import type { SyntheticEvent } from 'react';
import type { AnimatedValue, GestureResponderHandlers } from '@thestralui/ui/styling/types/native/index';
export type View = Hosts.View;
export type Text = Hosts.Text;
export declare const View: typeof Hosts.View;
export declare const Text: typeof Hosts.Text;
type Animation = {
    start(callback?: (result: {
        finished: boolean;
    }) => void): void;
    stop(): void;
    reset(): void;
};
type Animate = (value: AnimatedValue, options: {
    toValue: number | AnimatedValue;
    duration?: number;
    useNativeDriver?: boolean;
    [option: string]: unknown;
}) => Animation;
type Contact = 'onPressStart' | 'onPressEnd' | 'onLongPress' | 'onPressMove';
type WebContact<K extends Contact> = Parameters<NonNullable<PressConfig[K]>>[0] & Omit<SyntheticEvent<HTMLElement>, 'nativeEvent' | 'type'> & {
    type?: string;
};
export interface PressResponderConfig extends Omit<PressConfig, Contact> {
    onPressStart?(event: WebContact<'onPressStart'>): void;
    onPressEnd?(event: WebContact<'onPressEnd'>): void;
    onLongPress?(event: WebContact<'onLongPress'>): void;
    onPressMove?(event: WebContact<'onPressMove'>): void;
}
export * from '@thestralui/web/environment/visual-dimensions';
type WebSelection<T> = T extends unknown ? 'web' extends keyof T ? T['web'] | (string extends keyof T ? undefined : never) : undefined : never;
export declare const Platform: {
    OS: string;
    select<T extends object>(obj: T & {
        web?: unknown;
    }): WebSelection<T>;
};
export declare const StyleSheet: {
    create<T>(styles: T): T;
    flatten(styles: unknown): Record<string, unknown>;
    compose(first: unknown, second: unknown): Record<string, unknown>;
    hairlineWidth: number;
    absoluteFill: React.CSSProperties;
    absoluteFillObject: React.CSSProperties;
};
export { Pressable, ScrollView, Image, ActivityIndicator, TextInput, Switch, } from '@thestralui/web/system-ui/controls';
type AnimatedHost = typeof Browser.Animated & {
    View: typeof import('./Hosts.js').View;
    Text: typeof import('./Hosts.js').Text;
    Value: typeof AnimatedValue;
    timing: Animate;
    spring: Animate;
    delay(ms: number): Animation;
    sequence(items: Animation[]): Animation;
    parallel(items: Animation[]): Animation;
    createAnimatedComponent<T>(component: T): T;
};
export declare const Animated: AnimatedHost;
export declare const PanResponder: (() => null) & {
    create(options: PanResponderConfig): {
        panHandlers: GestureResponderHandlers & {
            onClickCapture(event: SyntheticEvent): void;
        };
        getInteractionHandle(): number | undefined;
    };
};
export declare const Keyboard: {
    dismiss(): void;
    addListener(name: string, listener: (event: Event) => void): {
        remove(): void;
    };
    removeAllListeners(name: string): void;
};
export declare const Linking: {
    canOpenURL(url: string): Promise<boolean>;
    getInitialURL(): Promise<string>;
    openURL(url: string, target?: string): Promise<object | void>;
};
//# sourceMappingURL=index.d.ts.map