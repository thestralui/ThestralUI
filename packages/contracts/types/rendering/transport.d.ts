export type PlayerError = 'unavailable' | 'network' | 'unsupported' | 'interrupted';
export type PlayState = 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'ended';
export type Playback = {
    state: PlayState;
    seconds: number;
    duration: number | null;
};
export type PlayerHandle = {
    seekTo(seconds: number): void;
};
export type PlaybackIntent = {
    revision: number;
    playing: boolean;
    cause: 'user' | 'command' | 'interruption' | 'end';
};
export type EngineProps = {
    revision: number;
    uri: string;
    label: string;
    playing: boolean;
    startAt: number;
    muted: boolean;
    systemControls: boolean;
    /** Suspend controls, including those on a full-screen surface. */
    disabled?: boolean;
    /** A system video surface can show this image behind its own controls. */
    poster?: string;
    /** Optional capabilities of this video surface, refreshed when its tracks change. */
    onVideoControls?: (controls: {
        fullscreen?: () => void;
        captions?: (visible: boolean) => void;
    }) => void;
    bind: (handle: PlayerHandle | null) => void;
    onPlayback: (snapshot: Playback) => void;
    onIntent: (event: PlaybackIntent) => void;
    onMutedChange: (muted: boolean, revision: number) => void;
    onError: (error: PlayerError) => void;
};
//# sourceMappingURL=transport.d.ts.map