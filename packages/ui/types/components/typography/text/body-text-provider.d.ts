import type { ReactNode } from 'react';
export declare function BodyTextProvider({ children, }: {
    children?: ReactNode;
    surface?: boolean;
    passThrough?: boolean;
}): ReactNode;
export declare function plainSystemLabel(_props: Record<string, any>, _typography?: 'body' | 'bodyLarge' | 'link', _href?: string): ReactNode;
export declare function useBodyTextStyle(): {
    inline?: boolean;
    render: typeof plainSystemLabel;
    style: {};
} | undefined;
export declare function useInlineText(): boolean;
export declare function withPlainLabel<P extends Record<string, any>, R>(fallback: (props: P, ref: R) => ReactNode): (props: P, ref: R) => ReactNode;
//# sourceMappingURL=body-text-provider.d.ts.map