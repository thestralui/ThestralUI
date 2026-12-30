/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
import * as React from 'react';
export declare const VirtualizedListContext: React.Context<null>;
/**
 * Resets the context. Intended for use by portal-like components (e.g. Modal).
 */
export declare function VirtualizedListContextResetter({ children }: {
    children: any;
}): React.JSX.Element;
/**
 * Sets the context with memoization. Intended to be used by `VirtualizedList`.
 */
export declare function VirtualizedListContextProvider({ children, value }: {
    children: any;
    value: any;
}): React.JSX.Element;
/**
 * Sets the `cellKey`. Intended to be used by `VirtualizedList` for each cell.
 */
export declare function VirtualizedListCellContextProvider({ cellKey, children }: {
    cellKey: any;
    children: any;
}): React.JSX.Element;
//# sourceMappingURL=VirtualizedListContext.d.ts.map