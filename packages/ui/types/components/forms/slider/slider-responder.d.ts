import * as React from 'react';
import type { SliderResponderProps } from './slider.types.js';
/**
 * The slider is dragged through the responder system, and thestralui views stopped
 * carrying responder props on web. This is the same responder system
 * react-native-web runs, used directly, so dragging behaves as it did when this
 * was a react-native `View`.
 */
export declare const SliderResponder: ({ disabled, isLocked, onResponderGrant, onResponderMove, onResponderRelease, children, }: SliderResponderProps) => React.JSX.Element;
//# sourceMappingURL=slider-responder.d.ts.map