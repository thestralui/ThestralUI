/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 * @format
 */
declare class ChildListCollection {
    _cellKeyToChildren: Map<any, any>;
    _childrenToCellKey: Map<any, any>;
    add(list: any, cellKey: any): void;
    remove(list: any): void;
    forEach(fn: any): void;
    forEachInCell(cellKey: any, fn: any): void;
    anyInCell(cellKey: any, fn: any): boolean;
    size(): number;
}
export { ChildListCollection };
export default ChildListCollection;
//# sourceMappingURL=ChildListCollection.d.ts.map