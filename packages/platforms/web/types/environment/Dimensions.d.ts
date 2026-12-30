/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
export type { WindowSize as DisplayMetrics } from '@thestralui/contracts/environment/viewport';
export declare class Dimensions {
    static get: (dimension: keyof {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }, owner?: Window | undefined) => import("@thestralui/contracts/environment/viewport").WindowSize;
    static set: (initialDimensions: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    } | null) => void;
    static addEventListener: (type: 'change', handler: (value: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }) => void, owner?: Window | undefined) => {
        remove: () => void;
    };
    static removeEventListener: (_type: 'change', handler: (value: {
        window: import("@thestralui/contracts/environment/viewport").WindowSize;
        screen: import("@thestralui/contracts/environment/viewport").WindowSize;
    }) => void, owner?: Window | undefined) => void;
}
export default Dimensions;
//# sourceMappingURL=Dimensions.d.ts.map