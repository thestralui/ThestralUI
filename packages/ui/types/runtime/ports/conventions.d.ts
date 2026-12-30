import type { ReactNode } from 'react';
type Props = Record<string, unknown>;
type Change = (next: string, previous: string) => void;
export declare let menuConventions: (name?: string) => {
    reverseDropdown: boolean;
    radio: boolean;
    choice(props: Props, value: unknown, change?: Change): {
        value: unknown;
        shouldDismissMenuOnSelect: boolean;
        onSelect: () => void;
    };
    trigger(forwarded: Props, child: ReactNode): void;
    root(direction?: 'ltr' | 'rtl'): {
        style: {
            direction: 'ltr' | 'rtl' | undefined;
        };
    };
} | undefined;
export declare let usesSystemMenuView: (name?: string) => boolean;
export declare function bindConventions(host: {
    menuConventions: typeof menuConventions;
    usesSystemMenuView: typeof usesSystemMenuView;
}): void;
export {};
//# sourceMappingURL=conventions.d.ts.map