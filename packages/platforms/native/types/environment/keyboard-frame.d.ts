import type { KeyboardMetrics } from '@thestralui/contracts/environment/insets';
type KeyboardEvent = {
    duration: number;
    endCoordinates: KeyboardMetrics;
};
type Subscription = {
    remove(): void;
};
type KeyboardHost<Event extends KeyboardEvent> = {
    Keyboard: {
        metrics?(): KeyboardMetrics | null | undefined;
        addListener(event: 'keyboardDidShow' | 'keyboardDidHide' | 'keyboardDidChangeFrame' | 'keyboardWillShow' | 'keyboardWillChangeFrame' | 'keyboardWillHide', receive: (event: Event) => void): Subscription;
        scheduleLayoutAnimation?(event: Event): void;
    };
    Dimensions: {
        get(name: 'screen'): {
            height: number;
        };
        addEventListener?(event: 'change', receive: () => void): Subscription;
    };
    Platform: {
        OS: string;
    };
    AppState?: {
        addEventListener?(event: 'change', receive: (state: string) => void): Subscription;
    };
};
interface KeyboardBridge {
    activeKeyboardWindow?(): Promise<string | undefined>;
}
export declare function createKeyboardFrame<Event extends KeyboardEvent>(ReactNative: KeyboardHost<Event>, readBridge: () => KeyboardBridge | undefined): (beforeAnimation?: boolean) => KeyboardMetrics | undefined;
export {};
//# sourceMappingURL=keyboard-frame.d.ts.map