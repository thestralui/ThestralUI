/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */
declare const AppStates: {
    readonly BACKGROUND: 'background';
    readonly ACTIVE: 'active';
};
type State = (typeof AppStates)[keyof typeof AppStates];
type Listener = (state: State) => void;
type Visibility = DocumentVisibilityState | 'prerender' | 'unloaded';
export declare class AppState {
    static isAvailable: false | Visibility | undefined;
    static get currentState(): "active" | "background";
    static addEventListener(type: string, handler: Listener): void;
}
export {};
//# sourceMappingURL=index.d.ts.map