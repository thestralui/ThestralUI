import { type ResolvedSizing } from '@thestralui/core/style/expand/sizing';
import { type ReactNode } from 'react';
export declare function emptyTitle(size: ResolvedSizing, theme: unknown): {
    color?: object | undefined;
    fontSize: number;
    lineHeight: string;
    fontFamily?: "System" | undefined;
} | {
    fontSize: string;
    lineHeight: string;
};
export declare function emptyDescription(size: ResolvedSizing, theme: unknown): {
    fontSize: string;
    lineHeight: string;
} | {
    color?: object | undefined;
    fontFamily: "System";
    fontSize: number;
    lineHeight: string;
};
export declare function emptyIconChild(children: ReactNode): ReactNode;
export declare const titleWeight: string;
export declare const emptyGap: (size: ResolvedSizing) => string | 4;
export declare const emptyIcon: {
    marginBottom: number;
};
export declare const emptyActions: {
    marginTop: number;
};
//# sourceMappingURL=empty-style.native.d.ts.map