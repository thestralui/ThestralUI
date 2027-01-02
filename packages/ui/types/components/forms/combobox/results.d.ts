import { type SelectMode } from '../select/selection-controller.js';
import type { Suggestion } from './combobox.model.js';
type Result = Suggestion & {
    id: string;
    section?: string;
    shortcut?: string;
};
export declare function useResults(items: Result[], values: string[], open: boolean, fontSize: number, maxHeight: number): {
    items: Result[];
    active: {
        id: string;
        index: number;
        activate: (i: number) => void;
        move(step: 1 | -1): void;
        first(): void;
        last(): void;
        chunk(step: 1 | -1): void;
    };
    list: {
        rows: {
            index: number;
            gap: number;
            onLayout({ nativeEvent: { layout } }: {
                nativeEvent: {
                    layout: {
                        width: number;
                        height: number;
                    };
                };
            }): void;
        }[];
        tail: number;
        lastVisible: number;
        scrollProps: {
            ref: (node: {
                scrollTo(options: {
                    y: number;
                    animated: boolean;
                }): void;
            } | null) => void;
            maxHeight: number;
            scrollEventThrottle: number;
            keyboardShouldPersistTaps: 'handled';
            onLayout({ nativeEvent: { layout: { width, height }, }, }: {
                nativeEvent: {
                    layout: {
                        width: number;
                        height: number;
                    };
                };
            }): void;
            onScroll({ nativeEvent: { contentOffset: { y }, }, }: {
                nativeEvent: {
                    contentOffset: {
                        y: number;
                    };
                };
            }): void;
        };
    };
};
export declare function Results({ results, direction, id, label, mode, values, pick, system, message, loading, readOnly, }: {
    results: ReturnType<typeof useResults>;
    direction: 'ltr' | 'rtl';
    id: string;
    label: string;
    mode: SelectMode;
    values: string[];
    pick: (id: string) => void;
    system: boolean;
    message?: string;
    loading?: boolean;
    readOnly: boolean;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=results.d.ts.map