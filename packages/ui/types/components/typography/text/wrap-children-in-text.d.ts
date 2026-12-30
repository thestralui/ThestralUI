import React from 'react';
import { type TextParentStyles } from './text.types.js';
type Props = TextParentStyles & {
    children?: React.ReactNode;
    size?: unknown;
};
export declare function wrapChildrenInText(TextComponent: any, propsIn: Props & {}, extraProps?: Record<string, any>): React.ReactNode[];
export {};
//# sourceMappingURL=wrap-children-in-text.d.ts.map