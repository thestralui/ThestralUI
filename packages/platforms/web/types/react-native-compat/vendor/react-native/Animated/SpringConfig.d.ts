/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
declare function fromOrigamiTensionAndFriction(tension: any, friction: any): {
    stiffness: number;
    damping: number;
};
declare function fromBouncinessAndSpeed(bounciness: any, speed: any): {
    stiffness: number;
    damping: number;
};
declare const SpringConfig: {
    fromOrigamiTensionAndFriction: typeof fromOrigamiTensionAndFriction;
    fromBouncinessAndSpeed: typeof fromBouncinessAndSpeed;
};
export { SpringConfig };
export default SpringConfig;
//# sourceMappingURL=SpringConfig.d.ts.map