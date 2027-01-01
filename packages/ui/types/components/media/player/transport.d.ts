import { type ReactNode } from 'react';
import type { PlayerProps } from './transport.types.js';
type FrameProps = {
    settings: PlayerProps & {
        poster?: string;
    };
    video?: (engine: ReactNode, poster: boolean, waiting: boolean, caption?: string) => ReactNode;
};
export declare function Transport({ settings, video }: FrameProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=transport.d.ts.map