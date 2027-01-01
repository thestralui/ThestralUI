import { type Stroke } from './signature-pad.model.js';
type Props = {
    strokes: readonly Stroke[];
    system: boolean;
    enabled: boolean;
    testID?: string;
    height: number;
    complete(stroke: Stroke): void;
    error(reason: 'limit' | 'capture'): void;
};
export declare function InkSurface({ strokes, enabled, system, height, complete, error, testID, }: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=ink-surface.d.ts.map