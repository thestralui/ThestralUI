import { type ReactNode } from 'react';
import type { PlayerProps } from './transport.types.js';
type FrameProps = {
    settings: PlayerProps;
    video?: (engine: ReactNode, poster: boolean) => ReactNode;
};
export declare function Transport({ settings, video }: FrameProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=transport.d.ts.map