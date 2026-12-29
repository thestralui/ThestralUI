/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Batchinator } from '../Batchinator/index.js';
import { ChildListCollection } from './ChildListCollection.js';
import { FillRateHelper } from '../FillRateHelper/index.js';
import { StateSafePureComponent } from './StateSafePureComponent.js';
import { ViewabilityHelper } from '../ViewabilityHelper.js';
declare class VirtualizedList extends StateSafePureComponent {
    _nestedChildLists: ChildListCollection;
    _viewabilityTuples: {
        viewabilityHelper: ViewabilityHelper;
        onViewableItemsChanged: any;
    }[];
    _scrollMetrics: {
        contentLength: number;
        dOffset: number;
        dt: number;
        offset: number;
        timestamp: number;
        velocity: number;
        visibleLength: number;
    };
    _highestMeasuredFrameIndex: number;
    _headerLength: number;
    _footerLength: number;
    _averageCellLength: number;
    _hasWarned: {};
    _fillRateHelper: FillRateHelper;
    _updateCellsToRenderBatcher: Batchinator;
    _scrollRef: any;
    static contextType: import("react").Context<null>;
    constructor(props: any);
    scrollToEnd(params: any): void;
    scrollToIndex(params: any): void;
    scrollToItem(params: any): void;
    scrollToOffset(params: any): void;
    recordInteraction(): void;
    flashScrollIndicators(): void;
    getScrollResponder(): any;
    getScrollableNode(): any;
    getScrollRef(): any;
    setNativeProps(props: any): void;
    render(): import("react").JSX.Element | null;
    _renderChildren(): any[];
    _captureRef: (ref: any) => void;
    _onContentSizeChange: (width: any, height: any) => void;
    _onLayout: (event: any) => void;
    _onScroll: (event: any) => void;
    __getFrameMetricsApprox(index: any, props: any): {
        length: number;
        offset: number;
    };
    _getOffsetApprox(index: any, props: any): number;
}
export { VirtualizedList };
export default VirtualizedList;
//# sourceMappingURL=index.d.ts.map