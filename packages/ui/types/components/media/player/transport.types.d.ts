import type { ComponentType, ReactNode, Ref } from 'react';
import type { EngineProps, PlayerError, PlayerHandle } from '@thestralui/contracts/rendering/transport';
import type { Named } from '../../control.types.js';
export type { EngineProps, Playback, PlaybackIntent, PlayerError, PlayerHandle, PlayState, } from '@thestralui/contracts/rendering/transport';
export type PlayerProps = Named & {
    source: string | null;
    engine?: ComponentType<EngineProps>;
    playing?: boolean;
    defaultPlaying?: boolean;
    onPlayingChange?: (playing: boolean) => void;
    muted?: boolean;
    defaultMuted?: boolean;
    onMutedChange?: (muted: boolean) => void;
    /** Initial position in seconds, read once per source. */
    startAt?: number;
    onProgress?: (seconds: number, duration: number | null) => void;
    onEnded?: () => void;
    onError?: (error: PlayerError) => void;
    disabled?: boolean;
    transcript?: ReactNode;
    ref?: Ref<PlayerHandle>;
};
//# sourceMappingURL=transport.types.d.ts.map