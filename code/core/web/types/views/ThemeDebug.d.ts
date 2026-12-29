import { type CSSProperties, type ReactElement, type ReactNode } from 'react';
export declare function ThemeDebug({ id, disabled, snapshot, templates, children, }: {
    id: string;
    disabled?: boolean;
    snapshot: object;
    templates: Record<'code' | 'div', ReactElement<{
        style?: CSSProperties;
    }>>;
    children: ReactNode;
}): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
//# sourceMappingURL=ThemeDebug.d.ts.map