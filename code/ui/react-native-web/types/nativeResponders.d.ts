import type { PressHandlers } from './pressability.js';
type PressConfig<Event> = {
    disabled?: boolean | null;
    delayPressStart?: number;
    delayPressEnd?: number;
    onPressStart?: (event: Event) => void;
    onPressEnd?: (event: Event) => void;
    onPressChange?: (active: boolean) => void;
};
export declare function useResponderPress<Event, Handlers extends PressHandlers<Event>>(config: PressConfig<Event>, usePressability: (config: {
    delayPressIn?: number;
    delayPressOut?: number;
    onPressIn(event: Event): void;
    onPressOut(event: Event): void;
}) => Handlers | null): Handlers | null;
export declare function createPanResponder<Options, Instance>(create: (options: Options) => Instance): (() => null) & {
    create: (options: Options) => Instance;
};
export {};
//# sourceMappingURL=nativeResponders.d.ts.map