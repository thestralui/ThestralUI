import { type StylePiece, type TextStyle } from '../styling/types/types.js';
import { type StyleTiming } from './timings.js';
/** Times useStyle and delivers its sample after the React render commits. */
export declare function useMeasuredStyle(piece: StylePiece | null | undefined, label: string, onMeasure?: (event: StyleTiming) => void): TextStyle | undefined;
//# sourceMappingURL=useMeasuredStyle.d.ts.map