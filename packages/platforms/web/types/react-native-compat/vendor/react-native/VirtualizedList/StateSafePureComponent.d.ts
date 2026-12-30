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
/**
 * `setState` is called asynchronously, and should not rely on the value of
 * `this.props` or `this.state`:
 * https://reactjs.org/docs/state-and-lifecycle.html#state-updates-may-be-asynchronous
 *
 * SafePureComponent adds runtime enforcement, to catch cases where these
 * variables are read in a state updater function, instead of the ones passed
 * in.
 */
declare class StateSafePureComponent extends React.PureComponent {
    _inAsyncStateUpdate: boolean;
    constructor(props: any);
    setState(partialState: any, callback: any): void;
    _installSetStateHooks(): void;
}
export { StateSafePureComponent };
export default StateSafePureComponent;
//# sourceMappingURL=StateSafePureComponent.d.ts.map