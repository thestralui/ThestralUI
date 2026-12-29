import type { CSSProperties, ReactElement, ReactNode } from 'react';
export declare let ThemeDebug: (props: {
    id: string;
    disabled?: boolean;
    snapshot: object;
    templates: Record<'code' | 'div', ReactElement<{
        style?: CSSProperties;
    }>>;
    children: ReactNode;
}) => ReactNode;
export declare function bindThemeDebug(host: {
    ThemeDebug: typeof ThemeDebug;
}): void;
//# sourceMappingURL=ThemeDebug.d.ts.map