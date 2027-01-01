import type { EngineProps, Playback, PlayerError, PlayerProps } from './transport.types.js';
export declare function usePlayback(props: PlayerProps, kind: 'audio' | 'video', systemControls: boolean): {
    Engine: import("react").ComponentType<EngineProps> | undefined;
    host: EngineProps;
    playing: boolean;
    muted: boolean;
    play: (next: boolean) => void;
    mute: (next: boolean) => void;
    seek: (value: number) => void;
    retry: import("react").ActionDispatch<[]>;
    attempt: number;
    error: PlayerError | undefined;
    interrupted: boolean;
    ended: boolean;
    videoControls: {
        fullscreen?: () => void;
        captions?: (visible: boolean) => void;
    };
    snapshot: Playback;
};
//# sourceMappingURL=use-playback.d.ts.map