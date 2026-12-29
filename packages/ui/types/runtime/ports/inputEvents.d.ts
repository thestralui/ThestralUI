import type { SyntheticEvent } from 'react';
export declare let subscribeInput: (release: (event: SyntheticEvent['nativeEvent'] & {
    type: string;
}) => void, interaction: (type: string) => void) => (() => void) | undefined;
export declare function bindInputEvents(host: {
    subscribeInput: typeof subscribeInput;
}): void;
//# sourceMappingURL=inputEvents.d.ts.map