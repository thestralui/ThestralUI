import { type ReactNode } from 'react';
export declare function useInlineText(): boolean;
export declare function withPlainLabel<P extends Record<string, any>, R>(fallback: (props: P, ref: R) => ReactNode): (props: P, ref: R) => string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
export declare function plainSystemLabel(props: Record<string, any>, typography?: 'body' | 'bodyLarge' | 'link', href?: string): import("react").JSX.Element | null;
export declare function BodyTextProvider({ children, surface, passThrough, }: {
    children?: ReactNode;
    surface?: boolean;
    passThrough?: boolean;
}): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
export declare function useBodyTextStyle(): {
    inline: boolean | undefined;
    render: (props: Record<string, any>) => import("react").ReactElement | null;
    style: {
        letterSpacing?: number;
        includeFontPadding?: boolean;
        color?: {} | undefined;
        fontSize?: number | undefined;
        lineHeight?: number | undefined;
    };
} | undefined;
//# sourceMappingURL=body-text-provider.native.d.ts.map