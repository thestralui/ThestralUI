export * from '@thestralui/react-native-use-responder-events';
export { usePressEvents } from '@thestralui/react-native-use-pressable';
import type * as Hosts from './Hosts.js';
import type { PanResponderConfig } from '@thestralui/react-native-pan-responder';
import type { SyntheticEvent } from 'react';
import type { AnimatedValue, GestureResponderHandlers } from '@thestralui/react-native-types';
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
type PressHandler = (event: SyntheticEvent<HTMLElement>) => void;
export type PressResponderConfig = {
    cancelable?: boolean | null;
    disabled?: boolean | null;
    delayLongPress?: number | null;
    delayPressStart?: number | null;
    delayPressEnd?: number | null;
    onPress?: PressHandler;
    onLongPress?: PressHandler;
    onPressMove?: PressHandler;
    onPressStart?: PressHandler;
    onPressEnd?: PressHandler;
    onPressChange?: (active: boolean) => void;
};
export * from './Dimensions.js';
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
export { Pressable, ScrollView, Image, ActivityIndicator, TextInput, Switch, } from './Controls.js';
export declare const Animated: {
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